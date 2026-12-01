export type PdfLevel = "low" | "balanced" | "strong";
export interface CompressPdfOptions { level: PdfLevel }
export const DEFAULTS: CompressPdfOptions = { level: "balanced" };
/** Longest side (px) images are reduced to, and JPEG quality, per level. Tuned by the Phase 0 spike. */
export const PRESETS: Record<PdfLevel, { maxEdge: number; quality: number }> = {
  low: { maxEdge: 2400, quality: 0.8 },
  balanced: { maxEdge: 1700, quality: 0.65 },
  strong: { maxEdge: 1200, quality: 0.45 },
};
/** Images smaller than this (bytes) are left alone: not worth it. */
export const MIN_IMAGE_BYTES = 20_000;
