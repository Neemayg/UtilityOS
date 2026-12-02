import { mimeMatches } from "@/core/registry/registry";

const EXT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif",
  avif: "image/avif", heic: "image/heic", heif: "image/heif", bmp: "image/bmp", tif: "image/tiff", tiff: "image/tiff",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", webm: "video/webm", mkv: "video/x-matroska", avi: "video/x-msvideo",
  mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg", oga: "audio/ogg", opus: "audio/ogg", flac: "audio/flac",
};

/** MIME type of a file, falling back to its extension when the browser reports none. */
export function typeOf(file: { name: string; type: string }): string {
  if (file.type && file.type !== "application/octet-stream") return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXT_TYPES[ext] ?? "";
}

const LABELS: Record<string, string> = {
  "application/pdf": "PDF",
  "image/*": "image",
  "video/*": "video",
  "audio/*": "audio",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "Word",
};

export function acceptsLabel(accepts: string[]): string {
  const names = accepts.map((a) => LABELS[a] ?? a.split("/").pop()!.toUpperCase());
  return names.length === 1 ? names[0]! : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export interface Rejection { name: string; reason: string }

/** Splits dropped files into accepted and rejected, with user-facing reasons. */
export function filterFiles(files: File[], accepts: string[], multiple: boolean): { accepted: File[]; rejected: Rejection[] } {
  const accepted: File[] = [];
  const rejected: Rejection[] = [];
  for (const f of files) {
    const type = typeOf(f);
    if (!accepts.some((p) => mimeMatches(type, p))) {
      rejected.push({ name: f.name, reason: `Only ${acceptsLabel(accepts)} files are supported` });
    } else if (!multiple && accepted.length >= 1) {
      rejected.push({ name: f.name, reason: "This tool takes one file" });
    } else {
      accepted.push(f);
    }
  }
  return { accepted, rejected };
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units[i]}`;
}
