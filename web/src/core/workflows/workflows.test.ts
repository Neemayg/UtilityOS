// @vitest-environment node
import "@/tools";
import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { toolById, allTools } from "@/core/registry/registry";
import { processor } from "@/tools/workflow/process";
import { canFollow, stepProblem } from "./compat";
import { PRESETS } from "./presets";
import { makePdf, file } from "@/test/pdfFixtures";

const ctx = { progress: () => {}, signal: new AbortController().signal };
const t = (id: string) => toolById(id)!;

describe("workflow compatibility", () => {
  it("chains by output type", () => {
    expect(canFollow(t("pdf.merge"), t("pdf.compress"))).toBe(true);
    expect(canFollow(t("pdf.to-images"), t("image.compress"))).toBe(true);
    expect(canFollow(t("pdf.merge"), t("image.resize"))).toBe(false);
    expect(stepProblem([t("pdf.merge"), t("image.resize")])).toBe("Resize images can't take the output of Merge PDFs.");
  });
  it("every preset is a valid chain", () => {
    for (const p of PRESETS) expect(stepProblem(p.steps.map((s) => toolById(s.toolId))), p.name).toBeNull();
  });
  it("the internal runner is hidden from listings", () => {
    expect(allTools().some((x) => x.id === "workflow.run")).toBe(false);
    expect(toolById("workflow.run")).toBeDefined();
  });
});

describe("running a workflow", () => {
  it("merge → rotate → extract feeds each output into the next step", async () => {
    const out = await processor.run([file(await makePdf("A", 2), "a.pdf"), file(await makePdf("B", 3), "b.pdf")], {
      steps: [{ toolId: "pdf.merge", options: {} }, { toolId: "pdf.rotate", options: { angle: 90, pages: "" } }, { toolId: "pdf.extract", options: { pages: "1-4", mode: "keep" } }],
    }, ctx);
    expect(out).toHaveLength(1);
    expect(out[0]!.name).toBe("a (merged) (rotated) (extracted).pdf");
    const d = await PDFDocument.load(await out[0]!.data.arrayBuffer());
    expect(d.getPageCount()).toBe(4);
    expect(d.getPages().every((p) => p.getRotation().angle === 90)).toBe(true);
  });
  it("names the failing step", async () => {
    await expect(processor.run([file(await makePdf("A", 2), "a.pdf")], { steps: [{ toolId: "pdf.extract", options: { pages: "9", mode: "keep" } }] }, ctx))
      .rejects.toMatchObject({ message: expect.stringMatching(/^Step 1 \(Extract or remove pages\): This PDF has 2 pages/) });
  });
  it("runs single-file tools once per input", async () => {
    const out = await processor.run([file(await makePdf("A", 2), "a.pdf"), file(await makePdf("B", 1), "b.pdf")], { steps: [{ toolId: "pdf.extract", options: { pages: "1", mode: "keep" } }] }, ctx);
    expect(out.map((o) => o.name)).toEqual(["a (extracted).pdf", "b (extracted).pdf"]);
  });
});
