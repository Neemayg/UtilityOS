// @vitest-environment node
import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { processor } from "./process";
import { layoutImage, DEFAULTS } from "./layout";
import { sniffImage, jpegOrientation, imageSize } from "@/tools/_shared/imageBytes";
import { makePng, jpegHeaderWithOrientation } from "@/test/imageFixtures";

const ctx = { progress: () => {}, signal: new AbortController().signal };
const png = (w: number, h: number, name: string) => new File([new Uint8Array(makePng(w, h))], name, { type: "image/png" });

describe("layoutImage", () => {
  it("fit: page = image at 96 DPI plus margins", () => {
    expect(layoutImage(800, 600, { pageSize: "fit", orientation: "auto", margin: "small" })).toEqual({ pageW: 636, pageH: 486, x: 18, y: 18, w: 600, h: 450 });
  });
  it("A4 auto picks landscape for wide images and centres", () => {
    const p = layoutImage(2000, 1000, { pageSize: "a4", orientation: "auto", margin: "none" });
    expect([p.pageW, p.pageH]).toEqual([841.89, 595.28]);
    expect(p.w).toBeCloseTo(841.89); expect(p.h).toBeCloseTo(420.945); expect(p.y).toBeCloseTo((595.28 - 420.945) / 2);
  });
  it("respects forced portrait and margins", () => {
    const p = layoutImage(2000, 1000, { pageSize: "letter", orientation: "portrait", margin: "large" });
    expect([p.pageW, p.pageH]).toEqual([612, 792]);
    expect(p.w).toBeCloseTo(540); expect(p.x).toBeCloseTo(36);
  });
});

describe("image bytes", () => {
  it("sniffs PNG and reads its size", () => {
    const b = makePng(31, 17);
    expect(sniffImage(b)).toBe("png");
    expect(imageSize(b)).toEqual({ width: 31, height: 17 });
  });
  it("reads EXIF orientation (big and little endian)", () => {
    expect(jpegOrientation(jpegHeaderWithOrientation(6))).toBe(6);
    expect(jpegOrientation(jpegHeaderWithOrientation(8, true))).toBe(8);
    expect(jpegOrientation(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2]))).toBe(1);
    expect(jpegOrientation(new Uint8Array([1, 2, 3]))).toBe(1);
  });
});

describe("images to PDF", () => {
  it("one page per image, in order, sized by layout", async () => {
    const [out] = await processor.run([png(800, 600, "wide.png"), png(300, 900, "tall.png")], { ...DEFAULTS, pageSize: "fit", margin: "none" }, ctx);
    expect(out!.name).toBe("Images (PDF).pdf");
    const doc = await PDFDocument.load(await out!.data.arrayBuffer());
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getPage(0).getSize()).toEqual({ width: 600, height: 450 });
    expect(doc.getPage(1).getSize()).toEqual({ width: 225, height: 675 });
  });
  it("single image is named after it", async () => {
    const [out] = await processor.run([png(10, 10, "receipt.png")], DEFAULTS, ctx);
    expect(out!.name).toBe("receipt (PDF).pdf");
  });
  it("needs at least one image", async () => {
    await expect(processor.run([], DEFAULTS, ctx)).rejects.toMatchObject({ message: "Add at least one image." });
  });
  it("non-image bytes with no browser decoder give a named error", async () => {
    await expect(processor.run([new File(["nope"], "fake.webp", { type: "image/webp" })], DEFAULTS, ctx)).rejects.toMatchObject({ file: "fake.webp" });
  });
});
