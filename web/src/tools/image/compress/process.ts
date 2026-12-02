import UPNG from "upng-js";
import { ToolError, type ToolProcessor, type OutputFile } from "@/core/registry/types";
import { outputName } from "@/core/output/naming";
import { chooseEncoder, fitWithin, QUALITY_STEPS, PNG_STEPS, type CompressOptions, type Encoder } from "./plan";
import { TARGETS, firstFitting } from "@/core/compress/targets";
import { formatBytes } from "@/ui/fileTypes";

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ToolError(`“${file.name}” couldn't be read as an image.`, file.name);
  }
}

async function encodeAt(bmp: ImageBitmap, width: number, height: number, enc: Encoder, step: number): Promise<Blob> {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d")!;
  if (enc.type === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, width, height); } // JPEG has no transparency
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, width, height);
  if (enc.type === "image/png") {
    const rgba = ctx.getImageData(0, 0, width, height).data;
    return new Blob([UPNG.encode([rgba.buffer as ArrayBuffer], width, height, PNG_STEPS[step]!)], { type: "image/png" });
  }
  return canvas.convertToBlob({ type: enc.type, quality: QUALITY_STEPS[step] });
}

/**
 * Finds the gentlest quality that reaches the size target. If even the lowest quality is too big,
 * the picture is scaled down (by the square root of the remaining ratio) and searched again.
 */
async function compressOne(file: File, o: CompressOptions): Promise<OutputFile> {
  const bmp = await decode(file);
  try {
    let { width, height } = fitWithin(bmp.width, bmp.height, o.maxDimension);
    const enc = chooseEncoder(file.type, o);
    const steps = enc.type === "image/png" ? PNG_STEPS.length : QUALITY_STEPS.length;
    const aim = file.size * TARGETS[o.level].aim;
    let blob: Blob | null = null;
    for (let round = 0; round < 4; round++) {
      const sizes = new Map<number, Blob>();
      const { index, fit } = await firstFitting(steps, async (i) => {
        const b = await encodeAt(bmp, width, height, enc, i);
        sizes.set(i, b);
        return b.size <= aim;
      });
      blob = sizes.get(index) ?? (await encodeAt(bmp, width, height, enc, index));
      if (fit || Math.max(width, height) <= 480) break;
      const shrink = Math.max(0.5, Math.min(0.92, Math.sqrt(aim / blob.size)));
      width = Math.max(1, Math.round(width * shrink)); height = Math.max(1, Math.round(height * shrink));
    }
    const resized = width !== bmp.width || height !== bmp.height;
    if (!blob || (blob.size >= file.size && enc.type === file.type && !resized)) {
      return { name: file.name, type: file.type, data: file, note: "Already optimised — kept the original." };
    }
    const pct = Math.round((1 - blob.size / file.size) * 100);
    return { name: outputName(file.name, "compressed", enc.ext), type: enc.type, data: blob,
      note: `${formatBytes(file.size)} → ${formatBytes(blob.size)} (${pct}% smaller${resized ? `, ${width}×${height}` : ""})` };
  } finally {
    bmp.close();
  }
}

export const processor: ToolProcessor<CompressOptions> = {
  async run(files, options, ctx) {
    if (files.length === 0) throw new ToolError("Add at least one image.");
    const out: OutputFile[] = [];
    const taken = new Set<string>();
    for (const [i, f] of files.entries()) {
      ctx.progress(i / files.length, `Compressing ${f.name}`);
      const r = await compressOne(f, options);
      if (taken.has(r.name)) r.name = outputName(f.name, "compressed", r.name.split(".").pop(), taken);
      taken.add(r.name);
      out.push(r);
    }
    ctx.progress(1);
    return out;
  },
};
