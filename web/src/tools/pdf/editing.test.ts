// @vitest-environment node
import { describe, it, expect } from "vitest";
import { PDFDocument, degrees } from "pdf-lib";
import { processor as numbers, toPdf } from "./page-numbers/process";
import { label } from "./page-numbers/options";
import { processor as watermark } from "./watermark/process";
import { validate as validateProtect } from "./protect/process";
import { assertWinAnsi } from "./_shared/text";
import { makePdf, file } from "@/test/pdfFixtures";
import { pageContents, hex } from "@/test/pdfText";

const ctx = { progress: () => {}, signal: new AbortController().signal };

describe("page numbers", () => {
  it("labels", () => {
    expect(label("page-n-of-total", 3, 5)).toBe("Page 3 of 5");
    expect(label("n-of-total", 1, 9)).toBe("1 / 9");
  });
  it("draws 'Page n of N' on every page", async () => {
    const [out] = await numbers.run([file(await makePdf("A", 5), "a.pdf")], { position: "bottom-center", format: "page-n-of-total", start: 1, size: 11, skipFirst: false }, ctx);
    expect(out!.name).toBe("a (numbered).pdf");
    const pages = await pageContents(await out!.data.arrayBuffer());
    expect(pages[2]).toContain(hex("Page 3 of 5"));
    expect(pages[4]).toContain(hex("Page 5 of 5"));
  });
  it("skip first page restarts numbering on page 2", async () => {
    const [out] = await numbers.run([file(await makePdf("A", 3), "a.pdf")], { position: "top-right", format: "n", start: 1, size: 11, skipFirst: true }, ctx);
    const pages = await pageContents(await out!.data.arrayBuffer());
    expect(pages[0]).not.toContain(hex("1"));
    expect(pages[1]).toContain(hex("1"));
    expect(pages[2]).toContain(hex("2"));
  });
  it("maps displayed coordinates for rotated pages", () => {
    expect(toPdf(10, 20, 600, 800, 0)).toEqual([10, 780]);
    expect(toPdf(10, 20, 600, 800, 90)).toEqual([20, 10]);
    expect(toPdf(10, 20, 600, 800, 180)).toEqual([590, 20]);
    expect(toPdf(10, 20, 600, 800, 270)).toEqual([580, 790]);
  });
  it("rejects silly sizes", async () => {
    await expect(numbers.run([file(await makePdf("A", 1), "a.pdf")], { position: "bottom-center", format: "n", start: 1, size: 200, skipFirst: false }, ctx)).rejects.toMatchObject({ message: "Font size must be between 6 and 48." });
  });
  it("works on a rotated page", async () => {
    const d = await PDFDocument.load(await makePdf("R", 1)); d.getPage(0).setRotation(degrees(90));
    const [out] = await numbers.run([file(await d.save(), "r.pdf")], { position: "bottom-center", format: "n", start: 7, size: 11, skipFirst: false }, ctx);
    expect((await pageContents(await out!.data.arrayBuffer()))[0]).toContain(hex("7"));
  });
});

describe("watermark", () => {
  it("stamps the text on each page, tiled or centred", async () => {
    for (const layout of ["center", "tiled"] as const) {
      const [out] = await watermark.run([file(await makePdf("A", 2), "a.pdf")], { text: "DRAFT", layout, opacity: 0.2, size: 60, color: "red", angle: 45 }, ctx);
      const pages = await pageContents(await out!.data.arrayBuffer());
      expect(pages.every((p) => p.includes(hex("DRAFT")))).toBe(true);
    }
  });
  it("explains empty and unsupported text", async () => {
    const f = file(await makePdf("A", 1), "a.pdf");
    await expect(watermark.run([f], { text: "  ", layout: "center", opacity: 0.2, size: 60, color: "gray", angle: 45 }, ctx)).rejects.toMatchObject({ message: "Enter the watermark text." });
    expect(() => assertWinAnsi("नमस्ते")).toThrow(/aren't supported yet/);
    expect(() => assertWinAnsi("Café — “quoted” €5")).not.toThrow();
  });
});

describe("protect validation", () => {
  it("needs matching passwords of 4+ characters", () => {
    expect(validateProtect({ password: "abc", confirm: "abc", allowPrinting: true, allowCopying: false })).toMatch(/at least 4/);
    expect(validateProtect({ password: "abcd", confirm: "abce", allowPrinting: true, allowCopying: false })).toMatch(/don't match/);
    expect(validateProtect({ password: "abcd", confirm: "abcd", allowPrinting: true, allowCopying: false })).toBeNull();
  });
});
