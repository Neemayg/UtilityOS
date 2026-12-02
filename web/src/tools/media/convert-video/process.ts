import type { ToolProcessor } from "@/core/registry/types";
import { QUALITY, type Level } from "../_shared/engine";
import { convertEach } from "../_shared/multi";

export interface ConvertVideoOptions { to: "mp4" | "webm" | "mov"; quality: Level }
export const DEFAULTS: ConvertVideoOptions = { to: "mp4", quality: "high" };

export const processor: ToolProcessor<ConvertVideoOptions> = {
  run: (files, o, ctx) => convertEach(files, ctx, "converted", () => ({ container: o.to, needsVideo: true, video: { bitrate: QUALITY[o.quality] }, audio: { bitrate: QUALITY[o.quality] } })),
};
