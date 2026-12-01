// @vitest-environment node
import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { processor } from "./process";
import { file } from "@/test/pdfFixtures";

const ctx = { progress: () => {}, signal: new AbortController().signal };
async function sized(widths: number[], name: string) {
  const d = await PDFDocument.create();
  widths.forEach((w) => d.addPage([w, 100]));
  return file(await d.save(), name);
}

describe("organize PDF", () => {
  it("reorders, rotates, drops and mixes pages from two files", async () => {
    const a = await sized([100, 200, 300], "a.pdf");
    const b = await sized([400], "b.pdf");
    const [out] = await processor.run([a, b], { pages: [{ file: 0, page: 2, rotate: 0 }, { file: 1, page: 0, rotate: 90 }, { file: 0, page: 0, rotate: -90 }] }, ctx);
    expect(out!.name).toBe("a (organized).pdf");
    const d = await PDFDocument.load(await out!.data.arrayBuffer());
    expect(d.getPages().map((p) => p.getWidth())).toEqual([300, 400, 100]);
    expect(d.getPages().map((p) => p.getRotation().angle)).toEqual([0, 90, 270]);
  });
  it("refuses an empty layout and out-of-range pages", async () => {
    const a = await sized([100], "a.pdf");
    await expect(processor.run([a], { pages: [] }, ctx)).rejects.toMatchObject({ message: "Keep at least one page." });
    await expect(processor.run([a], { pages: [{ file: 0, page: 5, rotate: 0 }] }, ctx)).rejects.toMatchObject({ message: expect.stringContaining("no longer exists") });
  });
});
