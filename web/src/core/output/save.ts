import { zipSync } from "fflate";
import type { OutputFile } from "../registry/types";
import { getSetting } from "../storage/prefs";

export const OUTPUT_FOLDER_KEY = "outputFolder";
export const ZIP_THRESHOLD = 3;

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function zip(files: OutputFile[]): Promise<Blob> {
  const entries: Record<string, Uint8Array> = {};
  for (const f of files) entries[f.name] = new Uint8Array(await f.data.arrayBuffer());
  return new Blob([zipSync(entries, { level: 0 })], { type: "application/zip" });
}

type DirHandle = FileSystemDirectoryHandle & {
  queryPermission?(d: { mode: "readwrite" }): Promise<PermissionState>;
};

async function writeToFolder(dir: DirHandle, files: OutputFile[]): Promise<boolean> {
  if (dir.queryPermission && (await dir.queryPermission({ mode: "readwrite" })) !== "granted") return false;
  for (const f of files) {
    const handle = await dir.getFileHandle(f.name, { create: true });
    const w = await handle.createWritable();
    await w.write(f.data);
    await w.close();
  }
  return true;
}

/** Saves to the chosen folder if one is set and permitted; otherwise downloads (ZIP when > 3 files). */
export async function saveOutputs(files: OutputFile[]): Promise<"folder" | "downloaded"> {
  const dir = await getSetting<DirHandle | null>(OUTPUT_FOLDER_KEY, null);
  if (dir && (await writeToFolder(dir, files).catch(() => false))) return "folder";
  if (files.length > ZIP_THRESHOLD) {
    download(await zip(files), `UtilityOS (${files.length} files).zip`);
  } else {
    files.forEach((f) => download(f.data, f.name));
  }
  return "downloaded";
}
