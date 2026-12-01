import { ToolError, type ToolProcessor, type OutputFile } from "@/core/registry/types";
import { outputName } from "@/core/output/naming";
import { decodeImage, encode, sameOrPng, EXT } from "../_shared/canvas";
import { targetSize, validate, type ResizeOptions } from "./size";

export const processor: ToolProcessor<ResizeOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add at least one image.");
    const problem = validate(o);
    if (problem) throw new ToolError(problem);
    const out: OutputFile[] = [];
    const taken = new Set<string>();
    for (const [i, f] of files.entries()) {
      ctx.progress(i / files.length, `Resizing ${f.name}`);
      const bmp = await decodeImage(f);
      const { width, height } = targetSize(bmp.width, bmp.height, o);
      const type = sameOrPng(f.type);
      const blob = await encode(bmp, width, height, type);
      bmp.close();
      const name = outputName(f.name, "resized", EXT[type], taken);
      taken.add(name);
      out.push({ name, type, data: blob, note: `${width} × ${height} px` });
    }
    ctx.progress(1);
    return out;
  },
};
