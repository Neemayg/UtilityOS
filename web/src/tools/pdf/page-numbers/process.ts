import { StandardFonts, rgb, degrees } from "pdf-lib";
import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { outputName } from "@/core/output/naming";
import { loadPdf } from "../_shared/loadPdf";
import { label, type PageNumberOptions } from "./options";
import { displayBox, toPdf as boxToPdf } from "../_shared/geometry";

const MARGIN = 28;

export const processor: ToolProcessor<PageNumberOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add a PDF.");
    if (!(o.size >= 6 && o.size <= 48)) throw new ToolError("Font size must be between 6 and 48.");
    if (!Number.isInteger(o.start) || o.start < 0) throw new ToolError("Start number must be 0 or more.");
    const out = [];
    for (const [fi, file] of files.entries()) {
      const doc = await loadPdf(file);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const numbered = o.skipFirst ? pages.length - 1 : pages.length;
      pages.forEach((page, i) => {
        if (o.skipFirst && i === 0) return;
        if (i % 20 === 0) ctx.progress((fi + i / pages.length) / files.length, `${file.name}: page ${i + 1}`);
        const n = o.start + (o.skipFirst ? i - 1 : i);
        const text = label(o.format, n, numbered + o.start - 1);
        const tw = font.widthOfTextAtSize(text, o.size);
        // Work in the page's displayed orientation, then map back to PDF space for rotated pages.
        const box = displayBox(page);
        const { rot, dw, dh } = box;
        const top = o.position.startsWith("top");
        const dx = o.position.endsWith("center") ? (dw - tw) / 2 : o.position.endsWith("right") ? dw - MARGIN - tw : MARGIN;
        const dy = top ? MARGIN + o.size : dh - MARGIN; // baseline, measured from the top of the displayed page
        const [x, y] = boxToPdf(box, dx, dy);
        page.drawText(text, { x, y, size: o.size, font, color: rgb(0.2, 0.2, 0.22), rotate: degrees(rot) });
      });
      out.push({ name: outputName(file.name, "numbered"), type: "application/pdf", data: bytesToBlob(await doc.save(), "application/pdf") });
    }
    ctx.progress(1);
    return out;
  },
};

/** Displayed (top-left origin, y down) → PDF user space for a page rotated by `rot` degrees clockwise. */
export function toPdf(dx: number, dy: number, w: number, h: number, rot: number): [number, number] {
  switch (((rot % 360) + 360) % 360) {
    case 90: return [dy, dx];
    case 180: return [w - dx, dy];
    case 270: return [w - dy, h - dx];
    default: return [dx, h - dy];
  }
}
