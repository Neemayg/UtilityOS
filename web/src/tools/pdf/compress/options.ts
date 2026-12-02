import type { Level } from "@/core/compress/targets";
export type PdfLevel = Level;
/** flatten: when nothing else reaches the size, turn pages into pictures (text stops being selectable). */
export interface CompressPdfOptions { level: PdfLevel; flatten?: boolean }
export const DEFAULTS: CompressPdfOptions = { level: "balanced", flatten: false };
/**
 * Image settings from gentlest to strongest: longest image side (px) and JPEG quality.
 * The compressor picks the first step that reaches the size target. The last step is
 * the quality floor: text in scans stays readable at ~900 px per page side.
 */
export const LADDER: { maxEdge: number; quality: number }[] = [
  { maxEdge: 4200, quality: 0.93 }, { maxEdge: 3600, quality: 0.9 }, { maxEdge: 3200, quality: 0.86 }, { maxEdge: 2800, quality: 0.82 }, { maxEdge: 2500, quality: 0.78 }, { maxEdge: 2200, quality: 0.74 },
  { maxEdge: 2000, quality: 0.7 }, { maxEdge: 1800, quality: 0.66 }, { maxEdge: 1650, quality: 0.62 }, { maxEdge: 1500, quality: 0.58 },
  { maxEdge: 1350, quality: 0.54 }, { maxEdge: 1250, quality: 0.5 }, { maxEdge: 1150, quality: 0.46 }, { maxEdge: 1050, quality: 0.42 },
  { maxEdge: 980, quality: 0.38 }, { maxEdge: 900, quality: 0.34 },
];
/** Images smaller than this (bytes) are left alone: not worth it. */
export const MIN_IMAGE_BYTES = 6_000;
export const PRESETS: Record<PdfLevel, { maxEdge: number; quality: number }> = { low: LADDER[4]!, balanced: LADDER[8]!, strong: LADDER[12]! };
