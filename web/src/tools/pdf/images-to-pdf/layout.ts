export type PageSize = "fit" | "a4" | "letter";
export type Orientation = "auto" | "portrait" | "landscape";
export type Margin = "none" | "small" | "large";

export interface ImagesToPdfOptions { pageSize: PageSize; orientation: Orientation; margin: Margin }
export const DEFAULTS: ImagesToPdfOptions = { pageSize: "a4", orientation: "auto", margin: "small" };

const SIZES = { a4: [595.28, 841.89], letter: [612, 792] } as const;
const MARGINS: Record<Margin, number> = { none: 0, small: 18, large: 36 };
/** Pixels are placed at 96 DPI (1 px = 0.75 pt) for "fit" pages. */
export const PX_TO_PT = 0.75;

export interface Placement { pageW: number; pageH: number; x: number; y: number; w: number; h: number }

/** Where an image of (displayed) size w×h px goes on its page. */
export function layoutImage(imgW: number, imgH: number, o: ImagesToPdfOptions): Placement {
  const m = MARGINS[o.margin];
  if (o.pageSize === "fit") {
    const w = imgW * PX_TO_PT, h = imgH * PX_TO_PT;
    return { pageW: w + 2 * m, pageH: h + 2 * m, x: m, y: m, w, h };
  }
  const [a, b] = SIZES[o.pageSize];
  const landscape = o.orientation === "landscape" || (o.orientation === "auto" && imgW > imgH);
  const pageW = landscape ? b : a, pageH = landscape ? a : b;
  const scale = Math.min((pageW - 2 * m) / imgW, (pageH - 2 * m) / imgH);
  const w = imgW * scale, h = imgH * scale;
  return { pageW, pageH, x: (pageW - w) / 2, y: (pageH - h) / 2, w, h };
}
