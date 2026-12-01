// @vitest-environment node
import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { processor as split } from "./split/process";
import { processor as extract } from "./extract/process";
import { processor as rotate } from "./rotate/process";
import { makePdf, file } from "@/test/pdfFixtures";

const ctx = { progress: () => {}, signal: new AbortController().signal };
const pages = async (b: Blob) => (await PDFDocument.load(await b.arrayBuffer())).getPageCount();
const doc10 = async () => file(await makePdf("D", 10), "notes.pdf");

describe("split", () => {
  it("every page → 10 one-page PDFs named by page", async () => {
    const out = await split.run([await doc10()], { mode: "each", every: 2, ranges: "" }, ctx);
    expect(out).toHaveLength(10);
    expect(out[0]!.name).toBe("notes (page 1).pdf");
    expect(await pages(out[9]!.data)).toBe(1);
  });
  it("every 3 pages → 3,3,3,1", async () => {
    const out = await split.run([await doc10()], { mode: "every", every: 3, ranges: "" }, ctx);
    expect(await Promise.all(out.map((o) => pages(o.data)))).toEqual([3, 3, 3, 1]);
    expect(out[3]!.name).toBe("notes (page 10).pdf");
    expect(out[0]!.name).toBe("notes (pages 1-3).pdf");
  });
  it("custom ranges, and refuses a no-op", async () => {
    const out = await split.run([await doc10()], { mode: "ranges", every: 2, ranges: "1-2, 9-" }, ctx);
    expect(await Promise.all(out.map((o) => pages(o.data)))).toEqual([2, 2]);
    await expect(split.run([await doc10()], { mode: "ranges", every: 2, ranges: "1-10" }, ctx)).rejects.toMatchObject({ message: expect.stringContaining("same PDF back") });
  });
});

describe("extract / remove", () => {
  it("keeps chosen pages in written order", async () => {
    const [o] = await extract.run([await doc10()], { pages: "5, 1-2", mode: "keep" }, ctx);
    expect(o!.name).toBe("notes (extracted).pdf");
    expect(await pages(o!.data)).toBe(3);
  });
  it("removes chosen pages; refuses removing all", async () => {
    const [o] = await extract.run([await doc10()], { pages: "1-3", mode: "remove" }, ctx);
    expect(await pages(o!.data)).toBe(7);
    await expect(extract.run([await doc10()], { pages: "1-", mode: "remove" }, ctx)).rejects.toMatchObject({ message: "That would remove every page. Keep at least one." });
  });
});

describe("rotate", () => {
  it("rotates all pages, or only chosen ones", async () => {
    const [all] = await rotate.run([await doc10()], { angle: 90, pages: "" }, ctx);
    const a = await PDFDocument.load(await all!.data.arrayBuffer());
    expect(a.getPages().every((p) => p.getRotation().angle === 90)).toBe(true);
    const [some] = await rotate.run([await doc10()], { angle: 270, pages: "2" }, ctx);
    const s = await PDFDocument.load(await some!.data.arrayBuffer());
    expect(s.getPages().map((p) => p.getRotation().angle).slice(0, 3)).toEqual([0, 270, 0]);
  });
});
