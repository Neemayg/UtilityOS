import { PDFName, PDFRawStream, PDFNumber, PDFArray, PDFDict, PDFBool, type PDFRef, type PDFDocument } from "pdf-lib";
import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { outputName } from "@/core/output/naming";
import { loadPdf } from "../_shared/loadPdf";
import { flateToRgba } from "./pixels";
import { PRESETS, MIN_IMAGE_BYTES, type CompressPdfOptions } from "./options";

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
function candidates(doc: PDFDocument): Candidate[] {
  const out: Candidate[] = [];
  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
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

async function reencode(c: Candidate, maxEdge: number, quality: number): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  let source: ImageBitmap | ImageData;
  try {
    source = c.kind === "dct"
      ? await createImageBitmap(new Blob([new Uint8Array(c.stream.contents)], { type: "image/jpeg" }))
      : new ImageData(flateToRgba(c.stream.contents, c.width, c.height, c.colors, c.predictor, c.columns), c.width, c.height);
  } catch {
    return null; // undecodable image: keep the original stream
  }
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
    source.close();
  }
  const blob = await canvas.convertToBlob({ type: "image/jpeg", quality });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), width, height };
}

export const processor: ToolProcessor<CompressPdfOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add a PDF to compress.");
    const preset = PRESETS[o.level];
    const results = [];
    for (const [fi, file] of files.entries()) {
      const doc = await loadPdf(file);
      const list = candidates(doc);
      let replaced = 0;
      for (const [i, c] of list.entries()) {
        ctx.progress((fi + i / Math.max(1, list.length)) / files.length, `${file.name}: image ${i + 1} of ${list.length}`);
        const r = await reencode(c, preset.maxEdge, preset.quality);
        if (!r || r.bytes.length >= c.stream.contents.length * 0.9) continue;
        const d = c.stream.dict;
        const dict = {
          Type: "XObject", Subtype: "Image", Width: r.width, Height: r.height,
          ColorSpace: "DeviceRGB", BitsPerComponent: 8, Filter: "DCTDecode",
        };
        const smask = d.get(N("SMask")); // soft mask may differ in size from the image; PDF scales it
        const intent = d.get(N("Intent"));
        const stream = doc.context.stream(r.bytes, dict);
        if (smask) stream.dict.set(N("SMask"), smask);
        if (intent) stream.dict.set(N("Intent"), intent);
        doc.context.assign(c.ref, stream);
        replaced++;
      }
      ctx.progress((fi + 0.95) / files.length, `Saving ${file.name}`);
      const bytes = await doc.save({ useObjectStreams: true });
      if (bytes.length >= file.size * 0.98) {
        results.push({ name: file.name, type: "application/pdf", data: file as Blob, note: replaced === 0 && list.length === 0 ? "No large images to shrink — this PDF is already compact." : "Already optimised — kept the original." });
      } else {
        results.push({ name: outputName(file.name, "compressed"), type: "application/pdf", data: bytesToBlob(bytes, "application/pdf") });
      }
    }
    ctx.progress(1);
    return results;
  },
};
