import { PDFName, PDFRawStream, PDFNumber, PDFArray, PDFDict, PDFBool, type PDFRef, type PDFDocument } from "pdf-lib";
import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { outputName } from "@/core/output/naming";
import { loadPdf } from "../_shared/loadPdf";
import { flateToRgba } from "./pixels";
import { LADDER, MIN_IMAGE_BYTES, type CompressPdfOptions } from "./options";
import { TARGETS, firstFitting } from "@/core/compress/targets";
import { formatBytes } from "@/ui/fileTypes";
import { optimizeStructure } from "./optimize";

const N = (s: string) => PDFName.of(s);

interface Candidate { ref: PDFRef; stream: PDFRawStream; width: number; height: number; kind: "dct" | "flate"; colors: 1 | 3 | 4; predictor: number; columns: number }

function num(dict: PDFDict, key: string): number | undefined {
  const v = dict.lookup(N(key));
  return v instanceof PDFNumber ? v.asNumber() : undefined;
}

function colorCount(doc: PDFDocument, cs: unknown): 1 | 3 | 4 | null {
  if (cs === N("DeviceGray")) return 1;
  if (cs === N("DeviceRGB")) return 3;
  if (cs === N("DeviceCMYK")) return 4;
  if (cs instanceof PDFArray && cs.lookup(0) === N("ICCBased")) {
    const icc = cs.lookup(1);
    const n = icc instanceof PDFRawStream ? num(icc.dict, "N") : undefined;
    return n === 1 || n === 3 || n === 4 ? n : null;
  }
  void doc;
  return null; // Indexed, Separation, Lab… left untouched
}

/** Finds image streams we can safely re-encode. */
export function candidates(doc: PDFDocument): Candidate[] {
  const out: Candidate[] = [];
  // Images used as transparency masks (/SMask, /Mask) must stay greyscale and exact — never re-encode them.
  const masks = new Set<string>();
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    for (const k of ["SMask", "Mask"]) { const m = obj.dict.get(N(k)); if (m && "objectNumber" in m) masks.add(String(m)); }
  }
  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    if (masks.has(String(ref))) continue;
    const d = obj.dict;
    if (d.lookup(N("Subtype")) !== N("Image")) continue;
    if (obj.contents.length < MIN_IMAGE_BYTES) continue;
    if (d.lookup(N("ImageMask")) === PDFBool.True || d.has(N("Decode")) || d.has(N("Mask"))) continue;
    const width = num(d, "Width"), height = num(d, "Height");
    if (!width || !height) continue;
    let filter = d.lookup(N("Filter"));
    if (filter instanceof PDFArray) filter = filter.size() === 1 ? filter.lookup(0) : undefined;
    const kind = filter === N("DCTDecode") ? "dct" : filter === N("FlateDecode") ? "flate" : null;
    if (!kind) continue;
    const colors = colorCount(doc, d.lookup(N("ColorSpace")));
    if (!colors) continue;
    let predictor = 1, columns = width;
    if (kind === "flate") {
      if (num(d, "BitsPerComponent") !== 8) continue;
      const parms = d.lookup(N("DecodeParms"));
      const p = parms instanceof PDFArray ? parms.lookup(0) : parms;
      if (p instanceof PDFDict) { predictor = num(p, "Predictor") ?? 1; columns = num(p, "Columns") ?? width; }
      if (predictor > 1 && predictor < 10) continue; // TIFF predictor: rare, skip
    }
    out.push({ ref, stream: obj, width, height, kind, colors, predictor, columns });
  }
  return out;
}

type Source = ImageBitmap | ImageData;
async function decode(c: Candidate): Promise<Source | null> {
  try {
    return c.kind === "dct"
      ? await createImageBitmap(new Blob([new Uint8Array(c.stream.contents)], { type: "image/jpeg" }))
      : new ImageData(flateToRgba(c.stream.contents, c.width, c.height, c.colors, c.predictor, c.columns), c.width, c.height);
  } catch {
    return null; // undecodable image: keep the original stream
  }
}
const release = (s: Source) => { if (!(s instanceof ImageData)) s.close(); };

async function reencode(c: Candidate, maxEdge: number, quality: number): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  const source = await decode(c);
  if (!source) return null;
  try { return await encode(source, maxEdge, quality); } finally { release(source); }
}

async function encode(source: Source, maxEdge: number, quality: number): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const sw = source.width, sh = source.height;
  const scale = Math.min(1, maxEdge / Math.max(sw, sh));
  const width = Math.max(1, Math.round(sw * scale)), height = Math.max(1, Math.round(sh * scale));
  const canvas = new OffscreenCanvas(width, height);
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, width, height);
  g.imageSmoothingQuality = "high";
  if (source instanceof ImageData) {
    const tmp = new OffscreenCanvas(sw, sh);
    tmp.getContext("2d")!.putImageData(source, 0, 0);
    g.drawImage(tmp, 0, 0, width, height);
  } else {
    g.drawImage(source, 0, 0, width, height);
  }
  const blob = await canvas.convertToBlob({ type: "image/jpeg", quality });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width, height };
}

/** A replacement is only worth it when clearly smaller than the original stream. */
const KEEP_RATIO = 0.97;

/**
 * Predicts the output size at each ladder step by test-encoding a sample of the images,
 * then picks the gentlest step at or below the target.
 */
async function chooseStep(list: Candidate[], fileSize: number, aimBytes: number, onProgress: (p: number) => void) {
  const imageBytes = list.reduce((s, c) => s + c.stream.contents.length, 0);
  const fixed = (fileSize - imageBytes) * 0.97; // text, fonts, structure (object streams trim a little)
  const sorted = [...list].sort((a, b) => b.stream.contents.length - a.stream.contents.length);
  const step = Math.max(1, Math.floor(sorted.length / 10));
  const sample = sorted.filter((_, i) => i % step === 0).slice(0, 10);
  const sampleOld = sample.reduce((s, c) => s + c.stream.contents.length, 0);
  const sources = (await Promise.all(sample.map(decode)));
  const cache = new Map<number, number>();
  let tries = 0;
  const estimate = async (i: number) => {
    if (cache.has(i)) return cache.get(i)!;
    let newBytes = 0;
    for (const [k, c] of sample.entries()) {
      const src = sources[k];
      const old = c.stream.contents.length;
      if (!src) { newBytes += old; continue; }
      const r = await encode(src, LADDER[i]!.maxEdge, LADDER[i]!.quality);
      newBytes += Math.min(old, r.bytes.length < old * KEEP_RATIO ? r.bytes.length : old);
    }
    const est = fixed + imageBytes * (newBytes / Math.max(1, sampleOld));
    cache.set(i, est);
    onProgress(Math.min(0.9, ++tries / 5));
    return est;
  };
  try {
    const { index, fit } = await firstFitting(LADDER.length, async (i) => (await estimate(i)) <= aimBytes);
    return { index, fit, fixed };
  } finally {
    sources.forEach((s) => s && release(s));
  }
}

async function compressAt(file: File, step: number, ctx: Parameters<ToolProcessor["run"]>[2], share: [number, number]) {
  const doc = await loadPdf(file);
  const list = candidates(doc);
  const { maxEdge, quality } = LADDER[step]!;
  for (const [i, c] of list.entries()) {
    ctx.progress(share[0] + (i / Math.max(1, list.length)) * share[1], `${file.name}: image ${i + 1} of ${list.length}`);
    const r = await reencode(c, maxEdge, quality);
    if (!r || r.bytes.length >= c.stream.contents.length * KEEP_RATIO) continue;
    const d = c.stream.dict;
    const dict = { Type: "XObject", Subtype: "Image", Width: r.width, Height: r.height, ColorSpace: "DeviceRGB", BitsPerComponent: 8, Filter: "DCTDecode" };
    const smask = d.get(N("SMask")); // soft mask may differ in size from the image; PDF scales it
    const intent = d.get(N("Intent"));
    const stream = doc.context.stream(r.bytes, dict);
    if (smask) stream.dict.set(N("SMask"), smask);
    if (intent) stream.dict.set(N("Intent"), intent);
    doc.context.assign(c.ref, stream);
  }
  return doc.save({ useObjectStreams: true });
}

export const processor: ToolProcessor<CompressPdfOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add a PDF to compress.");
    const target = TARGETS[o.level];
    const results = [];
    for (const [fi, file] of files.entries()) {
      const base = fi / files.length, span = 1 / files.length;
      const aimBytes = file.size * target.aim, hiBytes = file.size * target.hi;
      let note: string | undefined;

      // 1. Visually lossless clean-up.
      ctx.progress(base, `${file.name}: optimising`);
      const doc = await loadPdf(file);
      await optimizeStructure(doc, { stripTags: o.level !== "low" });
      let bytes = await doc.save({ useObjectStreams: true });

      // 2. Shrink images until the target is reached.
      if (bytes.length > aimBytes) {
        const stage = new File([bytes as BlobPart], file.name, { type: "application/pdf" });
        const list = candidates(await loadPdf(stage));
        if (list.length) {
          let { index } = await chooseStep(list, bytes.length, aimBytes, (p) => ctx.progress(base + span * (0.1 + p * 0.2), `${file.name}: finding the best settings`));
          let out = await compressAt(stage, index, ctx, [base + span * 0.3, span * 0.5]);
          if (out.length > hiBytes && index < LADDER.length - 1) { // the sample under-estimated: go stronger once
            index = Math.min(LADDER.length - 1, index + 2);
            out = await compressAt(stage, index, ctx, [base + span * 0.8, span * 0.1]);
          }
          if (out.length < bytes.length) bytes = out;
        }
      }

      // 3. Still too big: pictures-of-pages if allowed, otherwise say why.
      if (bytes.length > hiBytes) {
        if (o.flatten) {
          const { flattenToTarget } = await import("./flatten"); // pdf.js only when needed
          const flat = await flattenToTarget(file, aimBytes, ctx, [base + span * 0.9, span * 0.1]);
          if (flat.length < bytes.length) { bytes = flat; note = "Pages were turned into pictures to reach the size — text can no longer be selected or searched (run Recognize text to make it searchable again)."; }
        } else {
          note = `Reached ${Math.round((1 - bytes.length / file.size) * 100)}% smaller without losing quality — this PDF is mostly text and drawings. Tick "Reach the size even if pages become pictures" to go smaller.`;
        }
      }

      if (bytes.length >= file.size * 0.98) {
        results.push({ name: file.name, type: "application/pdf", data: file as Blob,
          note: o.flatten ? "Already optimised — kept the original." : "This PDF is already compact — it's mostly text, which can't shrink further unless pages become pictures (see the option above). Kept the original." });
      } else {
        const pct = Math.round((1 - bytes.length / file.size) * 100);
        results.push({ name: outputName(file.name, "compressed"), type: "application/pdf", data: bytesToBlob(bytes, "application/pdf"),
          note: `${formatBytes(file.size)} → ${formatBytes(bytes.length)} (${pct}% smaller)${note ? `. ${note}` : ""}` });
      }
    }
    ctx.progress(1);
    return results;
  },
};
