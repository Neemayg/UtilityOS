import { ToolError, type ToolProcessor, type OutputFile } from "@/core/registry/types";
import { openPdfForRender, renderPage } from "@/tools/_shared/pdfjs";
import { parseRanges, uniquePages } from "../_shared/ranges";
import { MAX_PIXELS, type ToImagesOptions } from "./options";

export const processor: ToolProcessor<ToImagesOptions> = {
  async run(files, o, ctx) {
    const file = files[0];
    if (!file) throw new ToolError("Add a PDF.");
    const { doc, close } = await openPdfForRender(file);
    try {
      const n = doc.numPages;
      const pages = o.pages.trim() ? uniquePages(parseRanges(o.pages, n)).map((i) => i + 1) : Array.from({ length: n }, (_, i) => i + 1);
      const base = file.name.replace(/\.pdf$/i, "");
      const ext = o.format === "png" ? "png" : "jpg";
      const out: OutputFile[] = [];
      for (const [i, p] of pages.entries()) {
        ctx.progress(i / pages.length, `Page ${p} of ${n}`);
        const first = await doc.getPage(p);
        const vp = first.getViewport({ scale: o.dpi / 72 });
        first.cleanup();
        if (vp.width * vp.height > MAX_PIXELS) throw new ToolError(`Page ${p} is too large to render at ${o.dpi} DPI. Choose a lower resolution.`);
        const { blob } = await renderPage(doc, p, o.dpi, o.format === "png" ? "image/png" : "image/jpeg");
        out.push({ name: `${base} (page ${p}).${ext}`, type: blob.type, data: blob });
      }
      ctx.progress(1);
      return out;
    } finally {
      await close();
    }
  },
};
