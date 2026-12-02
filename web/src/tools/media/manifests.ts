import type { ToolManifest } from "@/core/registry/types";

const VIDEO = ["video/*"];
const AUDIO = ["audio/*"];

export const compressVideo: ToolManifest = {
  id: "video.compress", slug: "compress-video", name: "Compress video",
  description: "Make videos smaller for WhatsApp, email or uploads.",
  category: "media", icon: "video", keywords: ["shrink video", "reduce video size", "mp4", "smaller video", "whatsapp"],
  accepts: VIDEO, multiple: true, minFiles: 1, workflowStep: true, produces: "video/mp4",
  actionLabel: (n) => (n > 1 ? `Compress ${n} videos` : "Compress video"),
  loadUI: () => import("./compress-video/ui").then((m) => m.ui), loadProcessor: () => import("./compress-video/process").then((m) => m.processor),
};
export const convertVideo: ToolManifest = {
  id: "video.convert", slug: "convert-video", name: "Convert video",
  description: "Change a video to MP4, WebM or MOV.",
  category: "media", icon: "video", keywords: ["mov to mp4", "webm to mp4", "mkv to mp4", "video converter", "format"],
  accepts: VIDEO, multiple: true, minFiles: 1, workflowStep: true,
  actionLabel: (n) => (n > 1 ? `Convert ${n} videos` : "Convert video"),
  loadUI: () => import("./convert-video/ui").then((m) => m.ui), loadProcessor: () => import("./convert-video/process").then((m) => m.processor),
};
export const trimMedia: ToolManifest = {
  id: "media.trim", slug: "trim", name: "Trim video or audio",
  description: "Cut the start and end off a video or song.",
  category: "media", icon: "trim", keywords: ["cut", "trim video", "trim audio", "clip", "shorten", "crop video length", "ringtone"],
  accepts: [...VIDEO, ...AUDIO], multiple: false, minFiles: 1, workflowStep: false,
  actionLabel: () => "Save trimmed file",
  loadUI: () => import("./trim/ui").then((m) => m.ui), loadProcessor: () => import("./trim/process").then((m) => m.processor),
};
export const extractAudio: ToolManifest = {
  id: "video.extract-audio", slug: "extract-audio", name: "Extract audio",
  description: "Save the sound from a video as M4A, WAV or OGG.",
  category: "media", icon: "music", keywords: ["video to mp3", "mp4 to mp3", "rip audio", "get sound from video", "lecture audio"],
  accepts: VIDEO, multiple: true, minFiles: 1, workflowStep: true,
  actionLabel: (n) => (n > 1 ? `Extract audio from ${n} videos` : "Extract audio"),
  loadUI: () => import("./extract-audio/ui").then((m) => m.ui), loadProcessor: () => import("./extract-audio/process").then((m) => m.processor),
};
export const convertAudio: ToolManifest = {
  id: "audio.convert", slug: "convert-audio", name: "Convert audio",
  description: "Change audio to M4A, WAV or OGG — including from MP3.",
  category: "media", icon: "audio", keywords: ["wav to mp3", "m4a to mp3", "audio converter", "flac", "opus", "voice note"],
  accepts: [...AUDIO, ...VIDEO], multiple: true, minFiles: 1, workflowStep: true,
  actionLabel: (n) => (n > 1 ? `Convert ${n} files` : "Convert audio"),
  loadUI: () => import("./convert-audio/ui").then((m) => m.ui), loadProcessor: () => import("./convert-audio/process").then((m) => m.processor),
};
export const changeVolume: ToolManifest = {
  id: "audio.volume", slug: "change-volume", name: "Change volume",
  description: "Make audio or a video's sound louder, quieter or evenly loud.",
  category: "media", icon: "volume", keywords: ["louder", "boost volume", "normalize", "normalise", "quieter", "amplify", "gain"],
  accepts: [...AUDIO, ...VIDEO], multiple: true, minFiles: 1, workflowStep: true,
  actionLabel: (n) => (n > 1 ? `Adjust ${n} files` : "Adjust volume"),
  loadUI: () => import("./volume/ui").then((m) => m.ui), loadProcessor: () => import("./volume/process").then((m) => m.processor),
};
