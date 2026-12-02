/** Last resort for text/vector PDFs: each page becomes a JPEG picture sized to reach the target. Text is no longer selectable. */
import { PDFDocument } from "pdf-lib";
import { openPdfForRender } from "@/tools/_shared/pdfjs";
import type { JobContext } from "@/core/registry/types";
import { firstFitting } from "@/core/compress/targets";

const STEPS: { dpi: number; q: number }[] = [
  { dpi: 200, q: 0.8 }, { dpi: 170, q: 0.75 }, { dpi: 150, q: 0.72 }, { dpi: 130, q: 0.68 }, { dpi: 115, q: 0.64 },
  { dpi: 100, q: 0.6 }, { dpi: 90, q: 0.55 }, { dpi: 80, q: 0.5 },
];
const MAX_DPI = STEPS[0]!.dpi;

export async function flattenToTarget(file: File, aimBytes: number, ctx: JobContext, share: [number, number]): Promise<Uint8Array> {
  const opened = await openPdfForRender(file);
  try {
    const { doc } = opened;
    const n = doc.numPages;
    const draw = async (p: number, dpi: number) => {
      const page = await doc.getPage(p);
      const vp = page.getViewport({ scale: dpi / 72 });
      const canvas = new OffscreenCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
      const g = canvas.getContext("2d")!;
      g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: g as unknown as CanvasRenderingContext2D, canvas: canvas as unknown as HTMLCanvasElement, viewport: vp }).promise;
      const size = page.getViewport({ scale: 1 });
      page.cleanup();
      return { canvas, w: size.width, h: size.height };
    };
    const encode = async (src: OffscreenCanvas, s: { dpi: number; q: number }) => {
      const scale = s.dpi / MAX_DPI;
      let c = src;
      if (scale < 1) {
        c = new OffscreenCanvas(Math.max(1, Math.round(src.width * scale)), Math.max(1, Math.round(src.height * scale)));
        const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, c.width, c.height);
      }
      return new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: s.q })).arrayBuffer());
    };
    // Draw up to 3 sample pages once (the slow part for complex drawings), then try settings by scaling those pictures.
    const sample = [...new Set([1, Math.ceil(n / 2), n])];
    const drawn: OffscreenCanvas[] = [];
    for (const [k, p] of sample.entries()) {
      ctx.progress(share[0] + (k / sample.length) * share[1] * 0.3, `${file.name}: testing picture quality`);
      drawn.push((await draw(p, MAX_DPI)).canvas);
    }
    const { index } = await firstFitting(STEPS.length, async (i) => {
      let bytes = 0;
      for (const c of drawn) bytes += (await encode(c, STEPS[i]!)).length;
      return (bytes / drawn.length) * n * 1.02 + 2000 <= aimBytes;
    });
    const step = STEPS[index]!;
    const out = await PDFDocument.create();
    for (let p = 1; p <= n; p++) {
      ctx.progress(share[0] + share[1] * (0.3 + 0.7 * ((p - 1) / n)), `${file.name}: page ${p} of ${n}`);
      const r = await draw(p, step.dpi);
      const img = await out.embedJpg(new Uint8Array(await (await r.canvas.convertToBlob({ type: "image/jpeg", quality: step.q })).arrayBuffer()));
      out.addPage([r.w, r.h]).drawImage(img, { x: 0, y: 0, width: r.w, height: r.h });
    }
    return await out.save({ useObjectStreams: true });
  } finally {
    await opened.close();
  }
}
