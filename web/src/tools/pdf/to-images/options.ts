export interface ToImagesOptions { format: "jpeg" | "png"; dpi: 72 | 150 | 300; pages: string }
export const DEFAULTS: ToImagesOptions = { format: "jpeg", dpi: 150, pages: "" };
/** Guard against huge canvases (browser limit is ~16k px per side / ~268M px). */
export const MAX_PIXELS = 60_000_000;
