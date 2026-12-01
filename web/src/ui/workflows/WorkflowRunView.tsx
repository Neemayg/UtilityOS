"use client";
import "@/tools";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toolById } from "@/core/registry/registry";
import { getWorkflow } from "@/core/workflows/store";
import type { Workflow } from "@/core/workflows/types";
import { useJob } from "@/core/jobs/useJob";
import { addHistory } from "@/core/storage/history";
import { takeHandoff } from "@/core/handoff/handoff";
import { DropZone } from "../DropZone";
import { FileList, type FileItem } from "../FileList";
import { ResultPanel } from "../ResultPanel";
import { Icon } from "../icons";
import { filterFiles, type Rejection } from "../fileTypes";
import { StepChips } from "./StepChips";

let seq = 0;

export function WorkflowRunView() {
  const id = useSearchParams().get("id") ?? "";
  const [wf, setWf] = useState<Workflow | null | undefined>(undefined);
  const [items, setItems] = useState<FileItem[]>([]);
  const [rejected, setRejected] = useState<Rejection[]>([]);
  const job = useJob("workflow.run");
  const ran = useRef<File[]>([]);

  useEffect(() => { getWorkflow(id).then((w) => setWf(w ?? null)).catch(() => setWf(null)); }, [id]);
  const first = wf ? toolById(wf.steps[0]?.toolId ?? "") : undefined;
  const accepts = first?.accepts ?? ["*/*"];

  const add = (files: File[]) => {
    const r = filterFiles(files, accepts, true);
    setRejected(r.rejected);
    if (r.accepted.length) { job.reset(); setItems((c) => [...c, ...r.accepted.map((file) => ({ id: `w${seq++}`, file }))]); }
  };
  useEffect(() => { if (wf) { const h = takeHandoff(); if (h) add(h); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [wf]);

  useEffect(() => {
    const s = job.state;
    if (!wf || (s.status !== "done" && s.status !== "error")) return;
    addHistory({ toolId: "workflow.run", at: Date.now(), inputs: ran.current.map((f) => ({ name: f.name, size: f.size })), outputs: s.status === "done" ? s.outputs.map((o) => ({ name: o.name, size: o.data.size })) : [], status: s.status === "done" ? "ok" : "error", ...(s.status === "error" ? { error: `${wf.name}: ${s.message}` } : {}) }).catch(() => {});
  }, [job.state, wf]);

  if (wf === undefined) return <main className="tool-page"><div className="tool-loading" aria-busy="true" /></main>;
  if (wf === null) return <main className="page"><h1>Workflow not found</h1><p className="muted">It may have been deleted. <Link href="/workflows/">See all workflows</Link></p></main>;

  const files = items.map((i) => i.file);
  const running = job.state.status === "running";
  return (
    <main className="tool-page">
      <header className="tool-header">
        <span className="tile-icon tile-icon-lg cat-workflow"><Icon name="workflow" size={26} /></span>
        <div className="tool-header-text"><h1>{wf.name}</h1>{wf.description && <p className="muted">{wf.description}</p>}</div>
      </header>
      <StepChips steps={wf.steps} />
      {job.state.status === "done" ? (
        <ResultPanel outputs={job.state.outputs} inputBytes={files.reduce((s, f) => s + f.size, 0)} toolId="workflow.run" onStartOver={() => { setItems([]); job.reset(); }} />
      ) : (
        <>
          <DropZone accepts={accepts} multiple compact={items.length > 0} onFiles={add} onReject={setRejected} />
          {rejected.length > 0 && <ul className="notice notice-warn" role="alert">{rejected.map((r) => <li key={r.name}><strong>{r.name}</strong>: {r.reason}</li>)}</ul>}
          <FileList items={items} onChange={setItems} reorderable disabled={running} />
          {job.state.status === "error" && <p className="notice notice-error" role="alert"><Icon name="alert" size={16} /> {job.state.message}</p>}
          {items.length > 0 && (
            <div className="action-bar">
              {running ? (
                <>
                  <div className="progress" role="progressbar" aria-valuenow={Math.round((job.state as { progress: number }).progress * 100)} aria-valuemin={0} aria-valuemax={100}><div className="progress-fill" style={{ width: `${(job.state as { progress: number }).progress * 100}%` }} /></div>
                  <span className="muted progress-label">{(job.state as { label?: string }).label ?? "Working…"}</span>
                  <button type="button" className="btn btn-plain" onClick={job.cancel}>Cancel</button>
                </>
              ) : (
                <button type="button" className="btn btn-primary btn-lg" onClick={() => { ran.current = files; job.start(files, { steps: wf.steps }); }}>Run workflow</button>
              )}
            </div>
          )}
        </>
      )}
      <footer className="tool-footer muted">Processed on your device. Nothing is uploaded.</footer>
    </main>
  );
}
