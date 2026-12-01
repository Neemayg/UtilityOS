// @vitest-environment node
import { describe, it, expect } from "vitest";
import { processor } from "./process";
import { PDFDocument } from "pdf-lib";
import { makePdf, file } from "@/test/pdfFixtures";

/** Same text PDF, already saved compactly (object streams). */
async function compactPdf(): Promise<Uint8Array> {
  return (await PDFDocument.load(await makePdf("T", 3))).save({ useObjectStreams: true });
}

const ctx = { progress: () => {}, signal: new AbortController().signal };

describe("compress PDF (no browser image APIs needed)", () => {
  it("an uncompressed structure is re-saved compactly (smaller, same pages)", async () => {
    const f = file(await makePdf("T", 30), "loose.pdf");
    const [out] = await processor.run([f], { level: "balanced" }, ctx);
    expect(out!.name).toBe("loose (compressed).pdf");
    expect(out!.data.size).toBeLessThan(f.size);
    expect((await PDFDocument.load(await out!.data.arrayBuffer())).getPageCount()).toBe(30);
  });
  it("an already-compact text PDF is returned unchanged with a note", async () => {
    const f = file(await compactPdf(), "text.pdf");
    const [out] = await processor.run([f], { level: "balanced" }, ctx);
    expect(out!.name).toBe("text.pdf");
    expect(out!.note).toMatch(/already compact|Already optimised/);
    expect(out!.data.size).toBe(f.size);
  });
  it("rejects a damaged file by name", async () => {
    await expect(processor.run([file("junk", "bad.pdf")], { level: "balanced" }, ctx)).rejects.toMatchObject({ file: "bad.pdf" });
  });
});
