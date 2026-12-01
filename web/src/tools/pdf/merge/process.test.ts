// @vitest-environment node
import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { processor } from "./process";
import { makePdf, makeEncryptedPdf, file } from "@/test/pdfFixtures";
import type { JobContext } from "@/core/registry/types";

const ctx = (): JobContext & { seen: number[] } => {
  const seen: number[] = [];
  return { seen, progress: (f) => void seen.push(f), signal: new AbortController().signal };
};

async function pageTexts(blob: Blob): Promise<number> {
  return (await PDFDocument.load(await blob.arrayBuffer())).getPageCount();
}

describe("merge PDFs", () => {
  it("merges a(3) + b(5) into 8 pages named after the first file", async () => {
    const c = ctx();
    const [out] = await processor.run([file(await makePdf("A", 3), "a.pdf"), file(await makePdf("B", 5), "b.pdf")], {}, c);
    expect(out!.name).toBe("a (merged).pdf");
    expect(out!.type).toBe("application/pdf");
    expect(await pageTexts(out!.data)).toBe(8);
    expect(c.seen.at(-1)).toBe(1);
  });

  it("follows input order (page sizes prove it)", async () => {
    const small = await PDFDocument.create(); small.addPage([100, 100]);
    const big = await PDFDocument.create(); big.addPage([500, 500]);
    const [out] = await processor.run([file(await big.save(), "big.pdf"), file(await small.save(), "small.pdf")], {}, ctx());
    const doc = await PDFDocument.load(await out!.data.arrayBuffer());
    expect(doc.getPages().map((p) => p.getWidth())).toEqual([500, 100]);
  });

  it("rejects a password-protected file by name", async () => {
    await expect(processor.run([file(await makePdf("A", 1), "a.pdf"), file(await makeEncryptedPdf(), "encrypted.pdf")], {}, ctx()))
      .rejects.toMatchObject({ name: "ToolError", file: "encrypted.pdf", message: "“encrypted.pdf” is password-protected. Open it with Unlock PDF first, then try again." });
  });

  it("rejects a corrupt file by name", async () => {
    await expect(processor.run([file(await makePdf("A", 1), "a.pdf"), file("not a pdf at all", "corrupt.pdf")], {}, ctx()))
      .rejects.toMatchObject({ file: "corrupt.pdf", message: "“corrupt.pdf” couldn't be read. It may be damaged." });
  });

  it("needs at least 2 files", async () => {
    await expect(processor.run([file(await makePdf("A", 1), "a.pdf")], {}, ctx())).rejects.toMatchObject({ message: "Add at least 2 PDFs to merge." });
  });

  it("handles a 300-page document", async () => {
    const [out] = await processor.run([file(await makePdf("Big", 300), "big.pdf"), file(await makePdf("S", 1), "s.pdf")], {}, ctx());
    expect(await pageTexts(out!.data)).toBe(301);
  }, 30_000);
});
