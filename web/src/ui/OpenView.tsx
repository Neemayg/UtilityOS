"use client";
import "@/tools";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ToolPicker } from "./ToolPicker";

interface LaunchParams { files: FileSystemFileHandle[] }
type LaunchQueue = { setConsumer(cb: (p: LaunchParams) => void): void };

/** Target of "Open With → UtilityOS" in Finder (installed app). */
export function OpenView() {
  const [files, setFiles] = useState<File[] | null>(null);
  const router = useRouter();
  useEffect(() => {
    const q = (window as unknown as { launchQueue?: LaunchQueue }).launchQueue;
    if (!q) return;
    q.setConsumer(async ({ files: handles }) => {
      if (handles.length) setFiles(await Promise.all(handles.map((h) => h.getFile())));
    });
  }, []);
  return (
    <main className="page">
      <h1>Open files</h1>
      <p className="muted">{files ? "Choose what to do with your files." : "Open a PDF or image with UtilityOS from Finder to start here."}</p>
      {files && <ToolPicker files={files} onClose={() => router.push("/")} />}
    </main>
  );
}
