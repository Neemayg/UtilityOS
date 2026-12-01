import type { PDFPage } from "pdf-lib";

/**
 * The page as a viewer shows it: crop box, turned by /Rotate. Edits are stored in displayed points
 * (origin top-left, y down) so they line up with what pdf.js renders; `toPdf` maps them back.
 */
export interface DisplayBox { rot: number; x0: number; y0: number; w: number; h: number; dw: number; dh: number }

export function displayBox(page: PDFPage): DisplayBox {
  const rot = ((page.getRotation().angle % 360) + 360) % 360;
  const cb = page.getCropBox();
  return { rot, x0: cb.x, y0: cb.y, w: cb.width, h: cb.height, dw: rot % 180 ? cb.height : cb.width, dh: rot % 180 ? cb.width : cb.height };
}

/** Displayed (top-left origin, y down, points) → PDF user space. */
export function toPdf(b: DisplayBox, dx: number, dy: number): [number, number] {
  let x: number, y: number;
  switch (b.rot) {
    case 90: [x, y] = [dy, dx]; break;
    case 180: [x, y] = [b.w - dx, dy]; break;
    case 270: [x, y] = [b.w - dy, b.h - dx]; break;
    default: [x, y] = [dx, b.h - dy];
  }
  return [x + b.x0, y + b.y0];
}
