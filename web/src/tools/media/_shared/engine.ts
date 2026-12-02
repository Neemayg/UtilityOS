/**
 * Audio/video conversion on top of Mediabunny + WebCodecs (hardware-accelerated in Chrome).
 * Every media tool funnels through `convertMedia`, so formats, codec fallbacks, progress,
 * cancelling and error messages behave the same everywhere. Runs in the job worker.
 */
import {
  Input, Output, Conversion, BlobSource, BufferTarget, ALL_FORMATS, AudioSample, AudioSampleSink,
  Mp4OutputFormat, WebMOutputFormat, MovOutputFormat, WavOutputFormat, OggOutputFormat,
  getFirstEncodableAudioCodec, getFirstEncodableVideoCodec,
  QUALITY_LOW, QUALITY_MEDIUM, QUALITY_HIGH, type Quality, type OutputFormat, type VideoCodec, type AudioCodec,
  type ConversionVideoOptions, type ConversionAudioOptions,
} from "mediabunny";
import { ToolError, type JobContext } from "@/core/registry/types";

/** Output containers. No MP3: browsers can't encode it and the only encoder (LAME) is LGPL — Neemay chose to avoid it. */
export type Container = "mp4" | "webm" | "mov" | "m4a" | "wav" | "ogg";
export type Level = "low" | "medium" | "high";
export const QUALITY: Record<Level, Quality> = { low: QUALITY_LOW, medium: QUALITY_MEDIUM, high: QUALITY_HIGH };

export const MIME: Record<Container, string> = {
  mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg",
};
export const AUDIO_ONLY: Container[] = ["m4a", "wav", "ogg"];

function makeFormat(c: Container): OutputFormat {
  switch (c) {
    case "mp4": case "m4a": return new Mp4OutputFormat({ fastStart: "in-memory" });
    case "mov": return new MovOutputFormat({ fastStart: "in-memory" });
    case "webm": return new WebMOutputFormat();
    case "wav": return new WavOutputFormat();
    case "ogg": return new OggOutputFormat();
  }
}

/** Preferred codecs per container, best-compatibility first; the first one this browser can encode wins. */
const VIDEO_PREF: Partial<Record<Container, VideoCodec[]>> = { mp4: ["avc", "hevc", "vp9", "av1"], mov: ["avc", "hevc"], webm: ["vp9", "vp8", "av1"] };
const AUDIO_PREF: Record<Container, AudioCodec[]> = {
  mp4: ["aac", "opus"], mov: ["aac"], webm: ["opus", "vorbis"], m4a: ["aac"], wav: ["pcm-s16"], ogg: ["opus", "vorbis"],
};

export function openInput(file: File) {
  return new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
}

export interface ConvertSpec {
  container: Container;
  video?: Omit<ConversionVideoOptions, "codec"> | "discard";
  audio?: Omit<ConversionAudioOptions, "codec"> | "discard";
  trim?: { start?: number; end?: number };
  needsVideo?: boolean; // fail clearly if the input has no picture
  maxHeight?: number; // shrink taller videos to this height (never enlarges)
}

export async function convertMedia(file: File, spec: ConvertSpec, ctx: JobContext, share: [number, number] = [0, 1], label = file.name): Promise<Blob> {
  const input = openInput(file);
  try {
    const [vTrack, aTrack] = await Promise.all([input.getPrimaryVideoTrack(), input.getPrimaryAudioTrack()]).catch(() => {
      throw new ToolError(`“${file.name}” couldn't be opened. The format may not be supported, or the file is damaged.`, file.name);
    });
    if (!vTrack && !aTrack) throw new ToolError(`“${file.name}” has no audio or video that UtilityOS can read.`, file.name);
    if (spec.needsVideo && !vTrack) throw new ToolError(`“${file.name}” has no video.`, file.name);
    const audioOnly = AUDIO_ONLY.includes(spec.container);
    if (audioOnly && !aTrack) throw new ToolError(`“${file.name}” has no sound.`, file.name);

    const width = vTrack ? await vTrack.getDisplayWidth() : undefined;
    const height = vTrack ? await vTrack.getDisplayHeight() : undefined;
    const vCodec = !audioOnly && vTrack && spec.video !== "discard" ? await getFirstEncodableVideoCodec(VIDEO_PREF[spec.container] ?? [], { width, height }) : null;
    if (!audioOnly && vTrack && spec.video !== "discard" && !vCodec) throw new ToolError(`This browser can't create ${spec.container.toUpperCase()} video. Try WebM, or use Chrome.`);
    const aCodec = aTrack && spec.audio !== "discard" ? await getFirstEncodableAudioCodec(AUDIO_PREF[spec.container]) : null;
    if (audioOnly && !aCodec) throw new ToolError(`This browser can't create ${spec.container.toUpperCase()} audio.`);

    const target = new BufferTarget();
    const output = new Output({ format: makeFormat(spec.container), target });
    const conversion = await Conversion.init({
      input, output, showWarnings: false,
      video: audioOnly || spec.video === "discard" || !vCodec ? { discard: true } : {
        ...spec.video, codec: vCodec,
        // Shrink by the shorter side so portrait phone videos are treated like landscape ones.
        ...(spec.maxHeight && width && height && Math.min(width, height) > spec.maxHeight
          ? (height <= width ? { height: spec.maxHeight } : { width: spec.maxHeight }) : {}),
      },
      audio: spec.audio === "discard" || !aCodec ? { discard: true } : { ...spec.audio, codec: aCodec },
      trim: spec.trim,
    });
    if (!conversion.isValid) {
      const why = conversion.discardedTracks.map((d) => d.reason).join(", ");
      throw new ToolError(`“${file.name}” can't be converted to ${spec.container.toUpperCase()} in this browser${why ? ` (${why.replace(/_/g, " ")})` : ""}.`, file.name);
    }
    const [from, span] = share;
    conversion.onProgress = (p) => ctx.progress(from + Math.min(1, p) * span, label);
    const onAbort = () => { conversion.cancel().catch(() => {}); };
    ctx.signal.addEventListener("abort", onAbort, { once: true });
    try {
      await conversion.execute();
    } catch (e) {
      if (ctx.signal.aborted) throw new ToolError("Cancelled.");
      throw new ToolError(`“${file.name}” couldn't be processed: ${e instanceof Error ? e.message : "unknown error"}.`, file.name);
    } finally {
      ctx.signal.removeEventListener("abort", onAbort);
    }
    if (!target.buffer) throw new ToolError(`“${file.name}” produced no output.`, file.name);
    return new Blob([target.buffer], { type: MIME[spec.container] });
  } finally {
    input.dispose();
  }
}

/** Highest absolute sample value (0–1) across the primary audio track — for normalising. */
export async function measurePeak(file: File, ctx: JobContext, share: [number, number]): Promise<number> {
  const input = openInput(file);
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) throw new ToolError(`“${file.name}” has no sound.`, file.name);
    const duration = (await track.computeDuration()) || 1;
    let peak = 0, buf = new Float32Array(0);
    for await (const s of new AudioSampleSink(track).samples()) {
      if (ctx.signal.aborted) { s.close(); throw new ToolError("Cancelled."); }
      for (let c = 0; c < s.numberOfChannels; c++) {
        if (buf.length < s.numberOfFrames) buf = new Float32Array(s.numberOfFrames);
        s.copyTo(buf, { planeIndex: c, format: "f32-planar" });
        for (let i = 0; i < s.numberOfFrames; i++) { const v = Math.abs(buf[i]!); if (v > peak) peak = v; }
      }
      ctx.progress(share[0] + Math.min(1, s.timestamp / duration) * share[1], "Measuring loudness");
      s.close();
    }
    return peak;
  } finally {
    input.dispose();
  }
}

/** Returns a sample-processing function that multiplies every sample by `gain`, clipping at full scale. */
export function gainProcessor(gain: number) {
  return (s: AudioSample): AudioSample => {
    const n = s.numberOfFrames, ch = s.numberOfChannels;
    const data = new Float32Array(n * ch);
    for (let c = 0; c < ch; c++) {
      const plane = data.subarray(c * n, (c + 1) * n);
      s.copyTo(plane, { planeIndex: c, format: "f32-planar" });
      for (let i = 0; i < n; i++) { const v = plane[i]! * gain; plane[i] = v > 1 ? 1 : v < -1 ? -1 : v; }
    }
    const out = new AudioSample({ data, format: "f32-planar", numberOfChannels: ch, sampleRate: s.sampleRate, timestamp: s.timestamp });
    s.close();
    return out;
  };
}

/** The container to keep when a tool doesn't change the format (trim, volume). */
export function sameContainer(file: File): Container {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, Container> = { mp4: "mp4", m4v: "mp4", mov: "mov", webm: "webm", mkv: "webm", mp3: "m4a", m4a: "m4a", aac: "m4a", wav: "wav", ogg: "ogg", opus: "ogg", oga: "ogg", flac: "wav" };
  return map[ext] ?? (file.type.startsWith("audio/") ? "m4a" : "mp4");
}

/** Duration (s), display size and whether there is sound — for size-targeted compression. */
export async function probe(file: File): Promise<{ duration: number; width: number; height: number; hasAudio: boolean }> {
  const input = openInput(file);
  try {
    const [v, a] = await Promise.all([input.getPrimaryVideoTrack(), input.getPrimaryAudioTrack()]);
    const duration = await input.computeDuration();
    return { duration, width: v ? await v.getDisplayWidth() : 0, height: v ? await v.getDisplayHeight() : 0, hasAudio: !!a };
  } catch {
    throw new ToolError(`“${file.name}” couldn't be opened. The format may not be supported, or the file is damaged.`, file.name);
  } finally {
    input.dispose();
  }
}

export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
