import { StandardFonts, rgb, degrees, BlendMode, LineCapStyle, type PDFPage, type PDFFont } from "pdf-lib";
import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { outputName } from "@/core/output/naming";
import { loadPdf } from "../_shared/loadPdf";
import { assertWinAnsi } from "../_shared/text";
import { displayBox, toPdf, type DisplayBox } from "../_shared/geometry";
import { RGB, type Edit, type EditOptions } from "./types";

const LINE_HEIGHT = 1.25;

export const processor: ToolProcessor<EditOptions> = {
  async run(files, o, ctx) {
    const file = files[0];
    if (!file) throw new ToolError("Add a PDF.");
    if (!o.edits?.length) throw new ToolError("Make at least one change first.");
    const doc = await loadPdf(file);
    const pages = doc.getPages();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (const [i, e] of o.edits.entries()) {
      if (i % 25 === 0) ctx.progress(i / o.edits.length, "Applying changes");
      const page = pages[e.page];
      if (!page) throw new ToolError(`Page ${e.page + 1} doesn't exist in this PDF.`);
      await apply(doc, page, displayBox(page), e, font);
    }
    ctx.progress(1);
    return [{ name: outputName(file.name, "edited"), type: "application/pdf", data: bytesToBlob(await doc.save(), "application/pdf") }];
  },
};

type Doc = Awaited<ReturnType<typeof loadPdf>>;

/** Draw an upright box whose displayed top-left is (x, y) and size (w, h), all in displayed points. */
function boxAnchor(b: DisplayBox, x: number, y: number, h: number) {
  const [px, py] = toPdf(b, x, y + h); // the box's own bottom-left, as the viewer sees it
  return { x: px, y: py, rotate: degrees(b.rot) };
}

async function apply(doc: Doc, page: PDFPage, b: DisplayBox, e: Edit, font: PDFFont) {
  const X = (f: number) => f * b.dw, Y = (f: number) => f * b.dh;
  switch (e.kind) {
    case "text": {
      const text = e.text.replace(/\r/g, "");
      if (!text.trim()) return;
      assertWinAnsi(text, "Text");
      const size = e.size * b.dw;
      const color = rgb(...RGB[e.color]);
      text.split("\n").forEach((line, n) => {
        const baseline = Y(e.y) + size * (0.9 + n * LINE_HEIGHT); // y is the top of the first line (matches the editor's CSS line box)
        const [x, y] = toPdf(b, X(e.x), baseline);
        page.drawText(line, { x, y, size, font, color, rotate: degrees(b.rot) });
      });
      return;
    }
    case "highlight":
      page.drawRectangle({ ...boxAnchor(b, X(e.x), Y(e.y), Y(e.h)), width: X(e.w), height: Y(e.h), color: rgb(...RGB[e.color]), opacity: 0.4, blendMode: BlendMode.Multiply });
      return;
    case "whiteout":
      page.drawRectangle({ ...boxAnchor(b, X(e.x), Y(e.y), Y(e.h)), width: X(e.w), height: Y(e.h), color: rgb(1, 1, 1) });
      return;
    case "ink": {
      const thickness = e.width * b.dw;
      const color = rgb(...RGB[e.color]);
      const pts = e.points.map(([fx, fy]) => toPdf(b, X(fx), Y(fy)));
      if (pts.length === 1) pts.push([pts[0]![0] + 0.01, pts[0]![1]]);
      // drawSvgPath flips y, so negate it: one stroked path per stroke keeps files small.
      const d = pts.map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(2)} ${(-y).toFixed(2)}`).join(" ");
      page.drawSvgPath(d, { x: 0, y: 0, borderColor: color, borderWidth: thickness, borderLineCap: LineCapStyle.Round });
      return;
    }
    case "image": {
      const img = await doc.embedPng(e.png);
      page.drawImage(img, { ...boxAnchor(b, X(e.x), Y(e.y), Y(e.h)), width: X(e.w), height: Y(e.h) });
      return;
    }
  }
}
