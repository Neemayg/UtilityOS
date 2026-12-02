import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { outputName } from "@/core/output/naming";
import { convertMedia, sameContainer, MIME } from "../_shared/engine";

export interface TrimOptions { start: number; end: number }
export const DEFAULTS: TrimOptions = { start: 0, end: 0 };

export const processor: ToolProcessor<TrimOptions> = {
  async run(files, o, ctx) {
    const f = files[0];
    if (!f) throw new ToolError("Add a video or audio file.");
    if (!(o.end > o.start + 0.05)) throw new ToolError("The end must be after the start.");
    const container = sameContainer(f);
    const data = await convertMedia(f, { container, trim: { start: o.start, end: o.end } }, ctx);
    ctx.progress(1);
    return [{ name: outputName(f.name, "trimmed", container), type: MIME[container], data }];
  },
};
