import type { ToolProcessor } from "@/core/registry/types";
import { QUALITY } from "../_shared/engine";
import { convertEach } from "../_shared/multi";
import type { CompressVideoOptions } from "./options";

const LEVEL = { low: "high", medium: "medium", high: "low" } as const; // more compression = lower quality

export const processor: ToolProcessor<CompressVideoOptions> = {
  run: (files, o, ctx) => convertEach(files, ctx, "compressed", () => ({
    container: "mp4", needsVideo: true, maxHeight: o.maxHeight || undefined,
    video: { bitrate: QUALITY[LEVEL[o.level]], forceTranscode: true },
    audio: { bitrate: QUALITY[o.level === "high" ? "low" : "medium"] },
  })),
};
