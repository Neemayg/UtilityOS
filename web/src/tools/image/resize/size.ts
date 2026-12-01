export type ResizeMode = "percent" | "size";
export interface ResizeOptions { mode: ResizeMode; percent: number; width: number; height: number; keepAspect: boolean }
export const DEFAULTS: ResizeOptions = { mode: "percent", percent: 50, width: 1920, height: 1080, keepAspect: true };
export const MAX_SIDE = 16384;

/** Target pixel size. With keepAspect the image fits inside width×height (either may be 0 = free). */
export function targetSize(w: number, h: number, o: ResizeOptions): { width: number; height: number } {
  let tw: number, th: number;
  if (o.mode === "percent") {
    const s = o.percent / 100;
    tw = w * s; th = h * s;
  } else if (o.keepAspect) {
    const sx = o.width > 0 ? o.width / w : Infinity;
    const sy = o.height > 0 ? o.height / h : Infinity;
    const s = Math.min(sx, sy);
    tw = w * (Number.isFinite(s) ? s : 1); th = h * (Number.isFinite(s) ? s : 1);
  } else {
    tw = o.width > 0 ? o.width : w; th = o.height > 0 ? o.height : h;
  }
  return { width: Math.min(MAX_SIDE, Math.max(1, Math.round(tw))), height: Math.min(MAX_SIDE, Math.max(1, Math.round(th))) };
}

export function validate(o: ResizeOptions): string | null {
  if (o.mode === "percent" && !(o.percent > 0 && o.percent <= 1000)) return "Enter a percentage between 1 and 1000.";
  if (o.mode === "size" && !(o.width > 0 || o.height > 0)) return "Enter a width or a height.";
  if (o.mode === "size" && (o.width < 0 || o.height < 0)) return "Sizes can't be negative.";
  return null;
}
