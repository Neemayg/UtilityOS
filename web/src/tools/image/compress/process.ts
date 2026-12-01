import UPNG from "upng-js";
import { ToolError, type ToolProcessor, type OutputFile } from "@/core/registry/types";
import { outputName } from "@/core/output/naming";
import { chooseEncoder, fitWithin, type CompressOptions } from "./plan";

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ToolError(`“${file.name}” couldn't be read as an image.`, file.name);
  }
}

async function compressOne(file: File, o: CompressOptions): Promise<OutputFile> {
  const bmp = await decode(file);
  const { width, height } = fitWithin(bmp.width, bmp.height, o.maxDimension);
  const resized = width !== bmp.width || height !== bmp.height;
  const enc = chooseEncoder(file.type, o);
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d")!;
  if (enc.type === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, width, height); } // JPEG has no transparency
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, width, height);
  bmp.close();

  let blob: Blob;
  if (enc.type === "image/png") {
    const rgba = ctx.getImageData(0, 0, width, height).data;
    blob = new Blob([UPNG.encode([rgba.buffer as ArrayBuffer], width, height, enc.colors)], { type: "image/png" });
  } else {
    blob = await canvas.convertToBlob({ type: enc.type, quality: enc.quality });
  }

  const sameFormat = enc.type === file.type;
  if (blob.size >= file.size && sameFormat && !resized) {
    return { name: file.name, type: file.type, data: file, note: "Already optimised — kept the original." };
  }
  return { name: outputName(file.name, "compressed", enc.ext), type: enc.type, data: blob };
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
