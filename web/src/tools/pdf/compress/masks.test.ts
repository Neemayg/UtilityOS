// @vitest-environment node
import { describe, it, expect } from "vitest";
import { PDFDocument, PDFName } from "pdf-lib";
import { zlibSync } from "fflate";
import { candidates } from "./process";

describe("compress PDF candidates", () => {
  it("never picks a transparency mask (SMask) for re-encoding", async () => {
    const doc = await PDFDocument.create();
    const ctx = doc.context;
    const w = 200, h = 200;
    const rnd = () => Math.floor(Math.random() * 256);
    const noise = (n: number) => zlibSync(Uint8Array.from({ length: n }, rnd));
    const mask = ctx.register(ctx.stream(noise(w * h), { Type: "XObject", Subtype: "Image", Width: w, Height: h, ColorSpace: "DeviceGray", BitsPerComponent: 8, Filter: "FlateDecode" }));
    const img = ctx.stream(noise(w * h * 3), { Type: "XObject", Subtype: "Image", Width: w, Height: h, ColorSpace: "DeviceRGB", BitsPerComponent: 8, Filter: "FlateDecode" });
    img.dict.set(PDFName.of("SMask"), mask);
    const imgRef = ctx.register(img);
    const list = candidates(doc);
    expect(list.map((c) => String(c.ref))).toContain(String(imgRef));
    expect(list.map((c) => String(c.ref))).not.toContain(String(mask));
  });
});
