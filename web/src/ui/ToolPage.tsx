"use client";
import "@/tools";
import { useCallback, useEffect, useRef, useState } from "react";
import { toolBySlug } from "@/core/registry/registry";
import type { ToolUI } from "@/core/registry/types";
import { useJob } from "@/core/jobs/useJob";
import { takeHandoff } from "@/core/handoff/handoff";
import { addHistory } from "@/core/storage/history";
import { toggleFavourite, listFavourites, touchRecent } from "@/core/storage/prefs";
import { DropZone } from "./DropZone";
import { FileList, type FileItem } from "./FileList";
import { ResultPanel } from "./ResultPanel";
import { filterFiles, type Rejection } from "./fileTypes";
import { Icon } from "./icons";

let nextId = 0;
const toItems = (files: File[]): FileItem[] => files.map((file) => ({ id: `f${nextId++}`, file }));

export function ToolPage({ slug }: { slug: string }) {
  const manifest = toolBySlug(slug)!;
  const job = useJob(manifest.id);
  const [items, setItems] = useState<FileItem[]>([]);
  const [rejected, setRejected] = useState<Rejection[]>([]);
  const [ui, setUi] = useState<ToolUI<any> | null>(null);
  const [options, setOptions] = useState<unknown>(undefined);
  const [fav, setFav] = useState(false);
  const runFiles = useRef<File[]>([]);

  useEffect(() => {
    manifest.loadUI().then((u) => {
      setUi(u); setOptions(u.defaults);
      // Tools with their own page take handed-over files themselves.
      if (!u.CustomPage) { const handed = takeHandoff(); if (handed) addFiles(handed); }
    });
    listFavourites().then((f) => setFav(f.includes(manifest.id))).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manifest]);

  const addFiles = useCallback((files: File[]) => {
    const { accepted, rejected } = filterFiles(files, manifest.accepts, manifest.multiple);
    setRejected(rejected);
    if (accepted.length === 0) return;
    job.reset();
    setItems((cur) => (manifest.multiple ? [...cur, ...toItems(accepted)] : toItems(accepted.slice(0, 1))));
  }, [manifest, job]);

  // Files dropped anywhere on the page (not just the drop zone) are added too.
  useEffect(() => {
    if (ui?.CustomPage) return;
    const onDrop = (e: DragEvent) => { const files = Array.from(e.dataTransfer?.files ?? []); if (files.length && job.state.status !== "running") addFiles(files); };
    window.addEventListener("drop", onDrop);
    return () => window.removeEventListener("drop", onDrop);
  }, [addFiles, ui, job.state.status]);

  // Paste files with ⌘V.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length) { e.preventDefault(); addFiles(files); }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [addFiles]);

  // Record the outcome in history (names and sizes only).
  useEffect(() => {
    const s = job.state;
    if (s.status !== "done" && s.status !== "error") return;
    const inputs = runFiles.current.map((f) => ({ name: f.name, size: f.size }));
    const outputs = s.status === "done" ? s.outputs.map((o) => ({ name: o.name, size: o.data.size })) : [];
    addHistory({ toolId: manifest.id, at: Date.now(), inputs, outputs, status: s.status === "done" ? "ok" : "error", ...(s.status === "error" ? { error: s.message } : {}) }).catch(() => {});
  }, [job.state, manifest.id]);

  const files = items.map((i) => i.file);
  const running = job.state.status === "running";
  const enough = files.length >= manifest.minFiles;
  const start = () => {
    runFiles.current = files;
    touchRecent(manifest.id).catch(() => {});
    job.start(files, options);
  };
  const startOver = () => { setItems([]); setRejected([]); job.reset(); };
  const inputBytes = files.reduce((s, f) => s + f.size, 0);
  const Options = ui?.Options;

  return (
    <main className="tool-page">
      <header className="tool-header">
        <span className={`tile-icon tile-icon-lg cat-${manifest.category}`}><Icon name={manifest.icon} size={26} /></span>
        <div className="tool-header-text">
          <h1>{manifest.name}</h1>
          <p className="muted">{manifest.description}</p>
        </div>
        <button
          type="button"
          className={`icon-btn fav${fav ? " is-on" : ""}`}
          aria-pressed={fav}
          aria-label={fav ? "Remove from favourites" : "Add to favourites"}
          onClick={async () => setFav(await toggleFavourite(manifest.id))}
        >
          <Icon name="star" size={20} />
        </button>
      </header>

      {!ui ? (
        <div className="tool-loading" aria-busy="true" />
      ) : ui.CustomPage ? (
        <ui.CustomPage manifest={manifest} />
      ) : job.state.status === "done" ? (
        <ResultPanel outputs={job.state.outputs} inputBytes={inputBytes} toolId={manifest.id} onStartOver={startOver} />
      ) : (
        <>
          {(manifest.multiple || items.length === 0) && (
            <DropZone accepts={manifest.accepts} multiple={manifest.multiple} compact={items.length > 0} onFiles={addFiles} onReject={setRejected} />
          )}
          {rejected.length > 0 && (
            <ul className="notice notice-warn" role="alert">
              {rejected.map((r) => <li key={r.name}><strong>{r.name}</strong>: {r.reason}</li>)}
            </ul>
          )}
          <FileList items={items} onChange={(next) => { setItems(next); if (job.state.status === "error") job.reset(); }} reorderable={manifest.multiple} errorFile={job.state.status === "error" ? job.state.file : undefined} disabled={running} />
          {Options && items.length > 0 && <div className="options"><Options value={options} onChange={setOptions} files={files} /></div>}
          {job.state.status === "error" && <p className="notice notice-error" role="alert"><Icon name="alert" size={16} /> {job.state.message}</p>}
          {job.state.status === "cancelled" && <p className="notice" role="status">Cancelled. Nothing was saved.</p>}
          {items.length > 0 && (
            <div className="action-bar">
              {running ? (
                <>
                  <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((job.state as { progress: number }).progress * 100)}>
                    <div className="progress-fill" style={{ width: `${(job.state as { progress: number }).progress * 100}%` }} />
                  </div>
                  <span className="muted progress-label">{(job.state as { label?: string }).label ?? "Working…"}</span>
                  <button type="button" className="btn btn-plain" onClick={job.cancel}>Cancel</button>
                </>
              ) : (
                <>
                  {!enough && <span className="muted">Add at least {manifest.minFiles} files.</span>}
                  <button type="button" className="btn btn-primary btn-lg" disabled={!enough} onClick={start}>{manifest.actionLabel(files.length)}</button>
                </>
              )}
            </div>
          )}
        </>
      )}
      <footer className="tool-footer muted">Processed on your device. Nothing is uploaded.</footer>
    </main>
  );
}
