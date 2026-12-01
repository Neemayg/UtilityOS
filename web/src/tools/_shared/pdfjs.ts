/**
 * pdf.js for use inside the job Web Worker: renders with OffscreenCanvas, never touches the DOM,
 * and loads its own worker, fonts, cmaps and decoders from /engines/pdfjs (same origin).
 */
import type { PDFDocumentProxy } from "pdfjs-dist";
import { ToolError } from "@/core/registry/types";

// Absolute URLs: pdf.js resolves relative ones against document.baseURI, which does not exist in a worker.
const BASE = `${self.location.origin}/engines/pdfjs/`;

/** Mirrors pdf.js's BaseCanvasFactory contract (create/reset/destroy/getNoAlphaContext) with OffscreenCanvas. */
class OffscreenCanvasFactory {
  constructor(_opts?: unknown) {}
  create(width: number, height: number) {
    const canvas = new OffscreenCanvas(Math.max(1, width), Math.max(1, height));
    return { canvas, context: canvas.getContext("2d", { willReadFrequently: true })! };
  }
  getNoAlphaContext(canvas: OffscreenCanvas) {
    return canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  }
  reset(cc: { canvas: OffscreenCanvas }, width: number, height: number) {
    cc.canvas.width = Math.max(1, width);
    cc.canvas.height = Math.max(1, height);
  }
  destroy(cc: { canvas: OffscreenCanvas | null; context: unknown }) {
    if (cc.canvas) { cc.canvas.width = 0; cc.canvas.height = 0; }
    cc.canvas = null;
    cc.context = null;
  }
}

/** SVG filters need a DOM; transfer-function/HCM filters are skipped in the worker. */
class NoFilterFactory {
  constructor(_opts?: unknown) {}
  addFilter() { return "none"; }
  addHCMFilter() { return "none"; }
  addAlphaFilter() { return "none"; }
  addLuminosityFilter() { return "none"; }
  addHighlightHCMFilter() { return "none"; }
  destroy() {}
}

// Inside our job worker pdf.js uses its in-thread "fake worker" (it logs a warning). That is fine: parsing and
// rendering already run off the main thread here. pdf.js's own message handler ignores Comlink messages.
let lib: typeof import("pdfjs-dist") | null = null;
async function pdfjs() {
  if (!lib) {
    lib = await import("pdfjs-dist");
    lib.GlobalWorkerOptions.workerSrc = `${BASE}pdf.worker.min.mjs`;
  }
  return lib;
}

/** Opens a PDF for rendering. Call close() when done to free the pdf.js worker. */
export async function openPdfForRender(file: File): Promise<{ doc: PDFDocumentProxy; close(): Promise<void> }> {
  const p = await pdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  try {
    const task = p.getDocument({
      data,
      isEvalSupported: false,
      useWorkerFetch: true, // must be explicit: the default probes document.baseURI
      disableWorkerRendering: true, // we render on our own OffscreenCanvas in this worker
      enableXfa: false,
      disableFontFace: true,
      useSystemFonts: false,
      cMapUrl: `${BASE}cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `${BASE}standard_fonts/`,
      wasmUrl: `${BASE}wasm/`,
      iccUrl: `${BASE}iccs/`,
      CanvasFactory: OffscreenCanvasFactory,
      FilterFactory: NoFilterFactory,
    } as Parameters<typeof p.getDocument>[0]);
    const doc = await task.promise;
    return { doc, close: () => task.destroy() };
  } catch (e) {
    const name = e instanceof Error ? e.name : "";
    if (name === "PasswordException") throw new ToolError(`“${file.name}” is password-protected. Open it with Unlock PDF first, then try again.`, file.name);
    throw new ToolError(`“${file.name}” couldn't be read. It may be damaged.`, file.name);
  }
}

/** Renders one page (1-based) to an image blob at the given DPI. */
export async function renderPage(doc: PDFDocumentProxy, pageNumber: number, dpi: number, type: "image/jpeg" | "image/png", quality = 0.92): Promise<{ blob: Blob; width: number; height: number }> {
  const page = await doc.getPage(pageNumber);
  try {
    const viewport = page.getViewport({ scale: dpi / 72 });
    const width = Math.ceil(viewport.width), height = Math.ceil(viewport.height);
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    await page.render({ canvasContext: ctx as unknown as CanvasRenderingContext2D, canvas: canvas as unknown as HTMLCanvasElement, viewport }).promise;
    const blob = await canvas.convertToBlob(type === "image/png" ? { type } : { type, quality });
    return { blob, width, height };
  } finally {
    page.cleanup();
  }
}
