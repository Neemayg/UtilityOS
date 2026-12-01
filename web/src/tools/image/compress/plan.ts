/** Pure decisions for image compression (unit-tested; no DOM). */
export type Level = "low" | "balanced" | "strong";
export type OutFormat = "same" | "jpeg" | "webp";
export interface CompressOptions { level: Level; maxDimension: number /* 0 = keep */; format: OutFormat }
export const DEFAULTS: CompressOptions = { level: "balanced", maxDimension: 0, format: "same" };

export const QUALITY: Record<Level, number> = { low: 0.85, balanced: 0.72, strong: 0.55 };
/** Palette size for lossy PNG (UPNG); fewer colours = smaller file. */
export const PNG_COLORS: Record<Level, number> = { low: 256, balanced: 128, strong: 64 };

export type Encoder = { type: "image/jpeg" | "image/webp"; ext: "jpg" | "webp"; quality: number } | { type: "image/png"; ext: "png"; colors: number };

/** Which encoder to use for an input MIME type. Formats browsers can't encode (AVIF, GIF, BMP…) become JPEG or PNG. */
export function chooseEncoder(inputType: string, o: CompressOptions): Encoder {
  const q = QUALITY[o.level];
  if (o.format === "jpeg") return { type: "image/jpeg", ext: "jpg", quality: q };
  if (o.format === "webp") return { type: "image/webp", ext: "webp", quality: q };
  switch (inputType) {
    case "image/jpeg": return { type: "image/jpeg", ext: "jpg", quality: q };
    case "image/webp": return { type: "image/webp", ext: "webp", quality: q };
    case "image/png": case "image/gif": case "image/bmp": return { type: "image/png", ext: "png", colors: PNG_COLORS[o.level] };
    default: return { type: "image/jpeg", ext: "jpg", quality: q };
  }
}

/** Scales (w,h) down so the longest side is at most max; never upscales. */
export function fitWithin(w: number, h: number, max: number): { width: number; height: number } {
  if (!max || Math.max(w, h) <= max) return { width: w, height: h };
  const s = max / Math.max(w, h);
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
}
