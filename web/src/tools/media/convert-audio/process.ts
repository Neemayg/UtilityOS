import type { ToolProcessor } from "@/core/registry/types";
import { QUALITY, type Level } from "../_shared/engine";
import { convertEach } from "../_shared/multi";

export interface AudioOutOptions { to: "mp3" | "m4a" | "wav" | "ogg"; quality: Level }
export const DEFAULTS: AudioOutOptions = { to: "mp3", quality: "high" };

export const makeProcessor = (action: string): ToolProcessor<AudioOutOptions> => ({
  run: (files, o, ctx) => convertEach(files, ctx, action, () => ({ container: o.to, video: "discard", audio: o.to === "wav" ? {} : { bitrate: QUALITY[o.quality] } })),
});
export const processor = makeProcessor("converted");
