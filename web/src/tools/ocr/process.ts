import { PDFDocument, degrees } from "pdf-lib";
import { ToolError, type ToolProcessor, type OutputFile } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { outputName } from "@/core/output/naming";
import { openPdfForRender } from "../_shared/pdfjs";
import { loadPdf } from "../pdf/_shared/loadPdf";
import { displayBox, toPdf } from "../pdf/_shared/geometry";
import { startOcr } from "./engine";
import { flattenLighting } from "./prep";
import type { OcrOptions } from "./options";

const TARGET_DPI = 300;
const MAX_SIDE = 4200; // keeps memory sane on posters and huge scans

export const processor: ToolProcessor<OcrOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add a scanned PDF or an image.");
    let share = 0, step = 1, label = "Starting text recognition";
    ctx.progress(0, label);
    const tess = await startOcr((p) => ctx.progress(share + p * step, label));
    const out: OutputFile[] = [];
    try {
      for (const [fi, file] of files.entries()) {
        const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
        const texts: string[] = [];
        const layers: ({ pdf: Uint8Array } | null)[] = [];
        let skipped = 0;
        const recognize = async (canvas: OffscreenCanvas, dpi: number) => {
          const c2d = canvas.getContext("2d")!;
          const prepped = new OffscreenCanvas(canvas.width, canvas.height);
          prepped.getContext("2d")!.putImageData(flattenLighting(c2d.getImageData(0, 0, canvas.width, canvas.height)), 0, 0);
          const img = await prepped.convertToBlob({ type: "image/png" });
          await tess.setParameters({ user_defined_dpi: String(Math.round(dpi)) });
          const { data } = await tess.recognize(img, { pdfTextOnly: true }, { text: true, pdf: o.output === "pdf" });
          return { text: data.text ?? "", pdf: data.pdf ? Uint8Array.from(data.pdf) : null };
        };

        if (isPdf) {
          const opened = await openPdfForRender(file);
          try {
            const n = opened.doc.numPages;
            for (let p = 1; p <= n; p++) {
              if (ctx.signal.aborted) throw new ToolError("Cancelled.");
              step = 1 / files.length / n; share = (fi + (p - 1) / n) / files.length; label = `${file.name}: page ${p} of ${n}`;
              ctx.progress(share, label);
              const page = await opened.doc.getPage(p);
              if (o.skipText) {
                const tc = await page.getTextContent();
                const chars = tc.items.reduce((s, it) => s + ("str" in it ? it.str.trim().length : 0), 0);
                if (chars > 40) { // already has real text: keep it, don't add a second layer
                  texts.push(tc.items.map((it) => ("str" in it ? it.str + (it.hasEOL ? "\n" : " ") : "")).join("").trim());
                  layers.push(null); skipped++; page.cleanup(); continue;
                }
              }
              const vp1 = page.getViewport({ scale: 1 });
              const scale = Math.min(TARGET_DPI / 72, MAX_SIDE / Math.max(vp1.width, vp1.height));
              const vp = page.getViewport({ scale });
              const canvas = new OffscreenCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
              const c2d = canvas.getContext("2d")!;
              c2d.fillStyle = "#fff"; c2d.fillRect(0, 0, canvas.width, canvas.height);
              await page.render({ canvasContext: c2d as unknown as CanvasRenderingContext2D, canvas: canvas as unknown as HTMLCanvasElement, viewport: vp }).promise;
              page.cleanup();
              const r = await recognize(canvas, 72 * scale);
              texts.push(r.text.trim());
              layers.push(r.pdf ? { pdf: r.pdf } : null);
            }
          } finally { await opened.close(); }
        } else {
          step = 1 / files.length; share = fi / files.length; label = `Reading ${file.name}`;
          const bmp = await createImageBitmap(file).catch(() => { throw new ToolError(`“${file.name}” couldn't be opened as an image.`, file.name); });
          const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
          const canvas = new OffscreenCanvas(Math.round(bmp.width * scale), Math.round(bmp.height * scale));
          const c2d = canvas.getContext("2d")!;
          c2d.fillStyle = "#fff"; c2d.fillRect(0, 0, canvas.width, canvas.height);
          c2d.drawImage(bmp, 0, 0, canvas.width, canvas.height); bmp.close();
          const r = await recognize(canvas, TARGET_DPI);
          texts.push(r.text.trim());
          if (o.output === "pdf") out.push(await imagePdf(file, canvas, r.pdf));
        }

        const allText = texts.join("\n\n\f\n\n").trim();
        if (o.output === "text") {
          out.push({ name: outputName(file.name, "text", "txt"), type: "text/plain", data: new Blob([allText + "\n"], { type: "text/plain;charset=utf-8" }),
            note: allText ? undefined : "No text was found." });
        } else if (isPdf) {
          out.push(await overlay(file, layers, skipped, allText.length));
        }
      }
    } finally {
      await tess.terminate();
    }
    ctx.progress(1);
    return out;
  },
};

/** Lays each page's invisible text layer over the original page, so the PDF looks the same but is searchable. */
async function overlay(file: File, layers: ({ pdf: Uint8Array } | null)[], skipped: number, chars: number): Promise<OutputFile> {
  const doc = await loadPdf(file);
  const pages = doc.getPages();
  for (const [i, layer] of layers.entries()) {
    if (!layer || !pages[i]) continue;
    const [embedded] = await doc.embedPdf(layer.pdf, [0]);
    const page = pages[i]!, b = displayBox(page);
    const [x, y] = toPdf(b, 0, b.dh); // the rendered image's bottom-left, as displayed
    page.drawPage(embedded!, { x, y, width: b.dw, height: b.dh, rotate: degrees(b.rot) });
  }
  const done = layers.length - skipped;
  const note = done === 0 ? "Every page already had text, so nothing was changed."
    : chars === 0 ? "No text was found. Is the scan very faint or handwritten?"
    : skipped ? `Recognised ${done} page${done === 1 ? "" : "s"}; ${skipped} already had text.` : `Recognised ${done} page${done === 1 ? "" : "s"}. You can now search and copy text.`;
  return { name: outputName(file.name, "searchable"), type: "application/pdf", data: bytesToBlob(await doc.save(), "application/pdf"), note };
}

/** An image becomes a one-page PDF: the picture, with the invisible text on top. */
async function imagePdf(file: File, canvas: OffscreenCanvas, layer: Uint8Array | null): Promise<OutputFile> {
  const doc = await PDFDocument.create();
  const jpg = await doc.embedJpg(new Uint8Array(await (await canvas.convertToBlob({ type: "image/jpeg", quality: 0.9 })).arrayBuffer()));
  const w = (canvas.width * 72) / TARGET_DPI, h = (canvas.height * 72) / TARGET_DPI;
  const page = doc.addPage([w, h]);
  page.drawImage(jpg, { x: 0, y: 0, width: w, height: h });
  if (layer) { const [e] = await doc.embedPdf(layer, [0]); page.drawPage(e!, { x: 0, y: 0, width: w, height: h }); }
  return { name: outputName(file.name, "searchable", "pdf"), type: "application/pdf", data: bytesToBlob(await doc.save(), "application/pdf") };
}
