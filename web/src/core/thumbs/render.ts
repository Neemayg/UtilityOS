import { openPdfForRender } from "@/tools/_shared/pdfjs";
import { ToolError } from "@/core/registry/types";

/** Renders small page thumbnails (longest side ≈ size px) and streams them back one by one. Runs in the job worker. */
export async function renderThumbnails(file: File, size: number, onCount: (n: number) => void, onThumb: (page: number, blob: Blob) => void): Promise<{ ok: true } | { ok: false; message: string }> {
  let opened: Awaited<ReturnType<typeof openPdfForRender>> | null = null;
  try {
    opened = await openPdfForRender(file);
    const { doc } = opened;
    onCount(doc.numPages);
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const vp1 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: size / Math.max(vp1.width, vp1.height) });
      const canvas = new OffscreenCanvas(Math.max(1, Math.ceil(vp.width)), Math.max(1, Math.ceil(vp.height)));
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx as unknown as CanvasRenderingContext2D, canvas: canvas as unknown as HTMLCanvasElement, viewport: vp }).promise;
      page.cleanup();
      onThumb(p, await canvas.convertToBlob({ type: "image/jpeg", quality: 0.8 }));
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof ToolError ? e.message : `“${file.name}” couldn't be read. It may be damaged.` };
  } finally {
    await opened?.close();
  }
}
