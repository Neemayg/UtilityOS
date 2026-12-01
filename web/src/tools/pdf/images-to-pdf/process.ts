import { PDFDocument, degrees, type PDFImage } from "pdf-lib";
import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { outputName } from "@/core/output/naming";
import { bytesToBlob } from "@/core/output/bytes";
import { sniffImage, jpegOrientation } from "@/tools/_shared/imageBytes";
import { layoutImage, type ImagesToPdfOptions } from "./layout";

/** Re-encodes any browser-decodable image (WebP, AVIF, GIF, BMP, mirrored-EXIF JPEG…) to JPEG on white. */
async function reencode(file: File): Promise<Uint8Array> {
  if (typeof createImageBitmap !== "function" || typeof OffscreenCanvas === "undefined") {
    throw new ToolError(`“${file.name}” is in a format this browser can't convert.`, file.name);
  }
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ToolError(`“${file.name}” couldn't be read as an image.`, file.name);
  }
  const canvas = new OffscreenCanvas(bmp.width, bmp.height);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, bmp.width, bmp.height);
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  return new Uint8Array(await (await canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 })).arrayBuffer());
}

async function embed(doc: PDFDocument, file: File): Promise<{ img: PDFImage; orientation: number }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  try {
    if (kind === "png") return { img: await doc.embedPng(bytes), orientation: 1 };
    if (kind === "jpeg") {
      const orientation = jpegOrientation(bytes);
      // Rotations (1,3,6,8) are applied when drawing; mirrored ones (2,4,5,7) are rare — let the browser normalise them.
      if ([1, 3, 6, 8].includes(orientation)) return { img: await doc.embedJpg(bytes), orientation };
    }
  } catch {
    // fall through to a browser re-encode (e.g. CMYK or progressive edge cases)
  }
  return { img: await doc.embedJpg(await reencode(file)), orientation: 1 };
}

export const processor: ToolProcessor<ImagesToPdfOptions> = {
  async run(files, options, ctx) {
    if (files.length === 0) throw new ToolError("Add at least one image.");
    const doc = await PDFDocument.create();
    for (const [i, file] of files.entries()) {
      ctx.progress(i / files.length, `Adding ${file.name}`);
      const { img, orientation } = await embed(doc, file);
      const quarter = orientation === 6 || orientation === 8;
      const dispW = quarter ? img.height : img.width;
      const dispH = quarter ? img.width : img.height;
      const p = layoutImage(dispW, dispH, options);
      const page = doc.addPage([p.pageW, p.pageH]);
      // Draw so the image appears upright: rotate around the placement box.
      if (orientation === 6) page.drawImage(img, { x: p.x, y: p.y + p.h, width: p.h, height: p.w, rotate: degrees(-90) });
      else if (orientation === 8) page.drawImage(img, { x: p.x + p.w, y: p.y, width: p.h, height: p.w, rotate: degrees(90) });
      else if (orientation === 3) page.drawImage(img, { x: p.x + p.w, y: p.y + p.h, width: p.w, height: p.h, rotate: degrees(180) });
      else page.drawImage(img, { x: p.x, y: p.y, width: p.w, height: p.h });
    }
    ctx.progress(0.95, "Saving");
    const bytes = await doc.save();
    ctx.progress(1);
    const base = files.length === 1 ? files[0]!.name : "Images";
    return [{ name: outputName(base, "PDF", "pdf"), type: "application/pdf", data: bytesToBlob(bytes, "application/pdf") }];
  },
};
