import { ToolError, type ToolProcessor, type OutputFile } from "@/core/registry/types";
import { outputName } from "@/core/output/naming";
import { decodeImage, encode, EXT, type EncodeType } from "../_shared/canvas";

export interface ConvertOptions { to: "jpeg" | "png" | "webp" }
export const DEFAULTS: ConvertOptions = { to: "jpeg" };
const TYPES: Record<ConvertOptions["to"], EncodeType> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

export const processor: ToolProcessor<ConvertOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add at least one image.");
    const type = TYPES[o.to];
    const out: OutputFile[] = [];
    const taken = new Set<string>();
    for (const [i, f] of files.entries()) {
      ctx.progress(i / files.length, `Converting ${f.name}`);
      const bmp = await decodeImage(f);
      const blob = await encode(bmp, bmp.width, bmp.height, type);
      bmp.close();
      const name = outputName(f.name, "converted", EXT[type], taken);
      taken.add(name);
      out.push({ name, type, data: blob, ...(type === "image/jpeg" && f.type === "image/png" ? { note: "Transparent areas became white (JPG has no transparency)." } : {}) });
    }
    ctx.progress(1);
    return out;
  },
};
