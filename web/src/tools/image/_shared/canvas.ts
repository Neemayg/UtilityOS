import { ToolError } from "@/core/registry/types";

export type EncodeType = "image/jpeg" | "image/png" | "image/webp";
export const EXT: Record<EncodeType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Decodes an image honouring EXIF rotation. */
export async function decodeImage(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const heic = /\.(heic|heif)$/i.test(file.name) || /hei[cf]/.test(file.type);
    throw new ToolError(heic
      ? `“${file.name}” is a HEIC photo, which this browser can't open yet. Open it in Safari, or convert it on your iPhone/Mac first.`
      : `“${file.name}” couldn't be read as an image.`, file.name);
  }
}

/** Draws the bitmap at (width, height) and encodes it. JPEG gets a white background (no transparency). */
export async function encode(bmp: ImageBitmap, width: number, height: number, type: EncodeType, quality = 0.92): Promise<Blob> {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d")!;
  if (type === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, width, height); }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, width, height);
  return canvas.convertToBlob(type === "image/png" ? { type } : { type, quality });
}

/** Keeps a browser-encodable type; anything else (GIF, BMP, AVIF, TIFF…) becomes PNG. */
export function sameOrPng(type: string): EncodeType {
  return type === "image/jpeg" || type === "image/webp" || type === "image/png" ? type : "image/png";
}
