import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { outputName } from "@/core/output/naming";
import { openPdfForRender, renderPage } from "@/tools/_shared/pdfjs";
import { toLines, toBlocks, bodySize, type TextRun } from "./layout";
import { buildDocx, type PageContent } from "./docx";

/** Pages with fewer characters than this are treated as scans/pictures and inserted as images. */
const MIN_TEXT_CHARS = 25;

export const processor: ToolProcessor<Record<string, never>> = {
  async run(files, _o, ctx) {
    const file = files[0];
    if (!file) throw new ToolError("Add a PDF.");
    const { doc, close } = await openPdfForRender(file);
    try {
      const n = doc.numPages;
      const raw: { runs: TextRun[]; page: number }[] = [];
      let pageSize = { width: 595.28, height: 841.89 };
      for (let p = 1; p <= n; p++) {
        ctx.progress((p - 1) / n * 0.7, `Reading page ${p} of ${n}`);
        const page = await doc.getPage(p);
        if (p === 1) { const vp = page.getViewport({ scale: 1 }); pageSize = { width: vp.width, height: vp.height }; }
        const content = await page.getTextContent();
        const runs: TextRun[] = [];
        for (const it of content.items) {
          if (!("str" in it) || !it.str) continue;
          const t = it.transform as number[];
          const size = Math.hypot(t[2]!, t[3]!) || it.height || 10;
          runs.push({ str: it.str, x: t[4]!, y: t[5]!, width: it.width, size });
        }
        raw.push({ runs, page: p });
        page.cleanup();
      }
      const allLines = raw.flatMap((r) => toLines(r.runs));
      const body = bodySize(allLines) || 11;
      const pages: PageContent[] = [];
      let imagePages = 0;
      for (const [i, r] of raw.entries()) {
        ctx.progress(0.7 + (i / n) * 0.25, `Building page ${r.page}`);
        const chars = r.runs.reduce((s, x) => s + x.str.trim().length, 0);
        if (chars < MIN_TEXT_CHARS) {
          const { blob, width, height } = await renderPage(doc, r.page, 150, "image/jpeg", 0.85);
          pages.push({ kind: "image", jpeg: new Uint8Array(await blob.arrayBuffer()), width: Math.round(width * 96 / 150), height: Math.round(height * 96 / 150) });
          imagePages++;
        } else {
          pages.push({ kind: "text", blocks: toBlocks(toLines(r.runs), body) });
        }
      }
      ctx.progress(0.97, "Saving Word document");
      const docx = await buildDocx(pages, pageSize);
      ctx.progress(1);
      const note = imagePages === n
        ? "This PDF looks scanned, so pages were added as pictures. Text recognition (OCR) is coming later."
        : imagePages > 0 ? `${imagePages} page${imagePages > 1 ? "s were" : " was"} scanned and added as pictures.` : "Text and headings converted; complex layouts and tables may need tidying.";
      return [{ name: outputName(file.name, "converted", "docx"), type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", data: docx, note }];
    } finally {
      await close();
    }
  },
};
