import type { JobContext, OutputFile } from "@/core/registry/types";
import { ToolError } from "@/core/registry/types";
import { outputName } from "@/core/output/naming";
import { convertMedia, MIME, type ConvertSpec } from "./engine";

/** Runs one conversion per file, with progress split evenly and output names like "clip (compressed).mp4". */
export async function convertEach(files: File[], ctx: JobContext, action: string, spec: (f: File) => ConvertSpec): Promise<OutputFile[]> {
  if (files.length === 0) throw new ToolError("Add a file.");
  const out: OutputFile[] = [];
  for (const [i, f] of files.entries()) {
    const s = spec(f);
    const data = await convertMedia(f, s, ctx, [i / files.length, 1 / files.length], files.length > 1 ? `${f.name} (${i + 1} of ${files.length})` : f.name);
    out.push({ name: outputName(f.name, action, s.container), type: MIME[s.container], data });
  }
  ctx.progress(1);
  return out;
}
