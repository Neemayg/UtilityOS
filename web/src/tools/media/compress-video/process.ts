import { ToolError, type ToolProcessor, type OutputFile } from "@/core/registry/types";
import { outputName } from "@/core/output/naming";
import { TARGETS } from "@/core/compress/targets";
import { formatBytes } from "@/ui/fileTypes";
import { Quality } from "mediabunny";
import { convertMedia, probe } from "../_shared/engine";
import type { CompressVideoOptions } from "./options";

const AUDIO_BPS = { low: 128_000, balanced: 96_000, strong: 64_000 } as const;
const MIN_VIDEO_BPS = 120_000;
/** Below roughly this many bits per pixel per frame (H.264, 30 fps) the picture turns blocky — use a smaller size instead. */
const MIN_BPP = 0.045;
const HEIGHTS = [2160, 1440, 1080, 720, 540, 480, 360];

/** Bitrate that lands on the target size, and the largest resolution that bitrate can keep sharp. */
export function plan(size: number, duration: number, width: number, height: number, hasAudio: boolean, o: CompressVideoOptions) {
  const target = size * TARGETS[o.level].aim;
  const audio = hasAudio ? AUDIO_BPS[o.level] : 0;
  const total = (target * 8 * 0.97) / Math.max(0.5, duration); // ~3% container overhead
  const video = Math.max(MIN_VIDEO_BPS, Math.round(total - audio));
  const short = Math.min(width, height), long = Math.max(width, height) || 1;
  let cap = o.maxHeight || short;
  for (const h of HEIGHTS) {
    if (h > Math.min(cap, short)) continue;
    const pixels = h * (long * (h / short));
    if (video / (pixels * 30) >= MIN_BPP || h === HEIGHTS[HEIGHTS.length - 1]) { cap = h; break; }
  }
  return { video, audio, maxHeight: cap < short ? cap : undefined };
}

export const processor: ToolProcessor<CompressVideoOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add a video.");
    const out: OutputFile[] = [];
    const target = TARGETS[o.level];
    for (const [i, f] of files.entries()) {
      const info = await probe(f);
      if (!info.width) throw new ToolError(`“${f.name}” has no video.`, f.name);
      const p = plan(f.size, info.duration, info.width, info.height, info.hasAudio, o);
      const base = i / files.length, span = 1 / files.length;
      // Constant bitrate: hardware encoders treat a variable bitrate as a loose suggestion.
      const encode = (videoBps: number, maxHeight: number | undefined, share: [number, number], label: string) => convertMedia(f, {
        container: "mp4", needsVideo: true, maxHeight,
        video: { bitrate: new Quality({ bitrate: Math.max(60_000, Math.round(videoBps)), bitrateMode: "constant" }), forceTranscode: true },
        audio: p.audio ? { bitrate: new Quality({ bitrate: p.audio, bitrateMode: "constant" }) } : "discard",
      }, ctx, share, label);
      let data = await encode(p.video, p.maxHeight, [base, span * 0.7], f.name);
      // Safety net: still over the range? Correct the bitrate by how far off we were, and try once more.
      if (data.size > f.size * target.hi) {
        const audioBytes = (p.audio * info.duration) / 8;
        const videoBytes = Math.max(1, data.size - audioBytes);
        const wantVideo = Math.max(1, f.size * target.aim * 0.95 - audioBytes);
        const retry = await encode(p.video * (wantVideo / videoBytes), p.maxHeight, [base + span * 0.7, span * 0.3], `${f.name} (adjusting size)`);
        if (retry.size < data.size) data = retry;
      }
      // Very busy footage (grain, confetti, water) can defeat the encoder at full size: step the resolution down.
      const short = Math.min(info.width, info.height);
      for (const h of [720, 480]) {
        if (data.size <= f.size * target.hi || h >= Math.min(short, p.maxHeight ?? short)) continue;
        const smaller = await encode(p.video * 0.9, h, [base + span * 0.85, span * 0.15], `${f.name} (lowering resolution to ${h}p)`);
        if (smaller.size < data.size) { data = smaller; p.maxHeight = h; }
      }
      const pct = Math.round((1 - data.size / f.size) * 100);
      out.push({ name: outputName(f.name, "compressed", "mp4"), type: "video/mp4", data,
        note: pct > 0 ? `${formatBytes(f.size)} → ${formatBytes(data.size)} (${pct}% smaller${p.maxHeight ? `, ${p.maxHeight}p` : ""})` : "This video is already very compact." });
    }
    ctx.progress(1);
    return out;
  },
};
