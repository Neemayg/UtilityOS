import { PDFDocument, StandardFonts } from "pdf-lib";

export async function pdfBuffer(pages: number, size: [number, number] = [300, 200]): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) doc.addPage(size).drawText(`page ${i}`, { x: 20, y: 20, size: 12, font });
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}

export async function encryptedPdfBuffer(): Promise<Buffer> {
  const text = (await pdfBuffer(1)).toString("latin1").replace(/trailer\s*<<\s*/, (m) => `${m}/Encrypt 1 0 R\n`);
  return Buffer.from(text, "latin1");
}

export const pdfFile = (name: string, buffer: Buffer) => ({ name, mimeType: "application/pdf", buffer });

import type { Page } from "@playwright/test";

/** Encodes a w×h image of the given type in the browser (real JPEG/PNG/WebP bytes). */
export async function browserImage(page: Page, w: number, h: number, type: "image/jpeg" | "image/png" | "image/webp", color = "#3478f6"): Promise<Buffer> {
  const arr = await page.evaluate(async ({ w, h, type, color }) => {
    const c = new OffscreenCanvas(w, h);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w / 4, h / 4);
    const blob = await c.convertToBlob({ type, quality: 0.9 });
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }, { w, h, type, color });
  return Buffer.from(arr);
}

/** Inserts an EXIF APP1 segment with the given orientation right after the JPEG SOI marker. */
export function withExifOrientation(jpeg: Buffer, orientation: number): Buffer {
  const tiff = Buffer.alloc(26);
  tiff.write("MM", 0, "ascii"); tiff.writeUInt16BE(42, 2); tiff.writeUInt32BE(8, 4); tiff.writeUInt16BE(1, 8);
  tiff.writeUInt16BE(0x0112, 10); tiff.writeUInt16BE(3, 12); tiff.writeUInt32BE(1, 14); tiff.writeUInt16BE(orientation, 18);
  const body = Buffer.concat([Buffer.from("Exif\0\0", "binary"), tiff]);
  const seg = Buffer.concat([Buffer.from([0xff, 0xe1, (body.length + 2) >> 8, (body.length + 2) & 0xff]), body]);
  return Buffer.concat([jpeg.subarray(0, 2), seg, jpeg.subarray(2)]);
}
