import { PDFDocument, degrees } from "pdf-lib";

/** New PDF containing the given 0-based pages of src, in that order. */
export async function copyPages(src: PDFDocument, indices: number[]): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, indices);
  pages.forEach((p) => out.addPage(p));
  return out.save();
}

/** Adds `angle` (multiple of 90) to the rotation of the given pages (all when omitted). */
export function rotatePages(doc: PDFDocument, angle: number, indices?: number[]): void {
  const pages = doc.getPages();
  for (const i of indices ?? pages.keys()) {
    const p = pages[i];
    if (!p) continue;
    p.setRotation(degrees((((p.getRotation().angle + angle) % 360) + 360) % 360));
  }
}
