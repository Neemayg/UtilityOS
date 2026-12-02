"use client";
import { useEffect, useRef, useState } from "react";
import type { ToolManifest } from "@/core/registry/types";
import { useJob } from "@/core/jobs/useJob";
import { takeHandoff } from "@/core/handoff/handoff";
import { touchRecent } from "@/core/storage/prefs";
import { useJobHistory } from "@/core/storage/useJobHistory";
import { DropZone } from "@/ui/DropZone";
import { ResultPanel } from "@/ui/ResultPanel";
import { Icon } from "@/ui/icons";
import { filterFiles, type Rejection } from "@/ui/fileTypes";
import { fmtTime } from "../_shared/engine";

/** Trim: play the file, set start and end (sliders, playhead buttons or typed times), save the part between. */
export function TrimMedia({ manifest }: { manifest: ToolManifest }) {
  const job = useJob(manifest.id);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string>();
  const [duration, setDuration] = useState(0);
  const [range, setRange] = useState<[number, number]>([0, 0]);
  const [now, setNow] = useState(0);
  const [errors, setErrors] = useState<Rejection[]>([]);
  const media = useRef<HTMLVideoElement & HTMLAudioElement>(null);
  useJobHistory(manifest.id, job.state, file ? [file] : []);

  useEffect(() => { const h = takeHandoff(); if (h) open(h); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  function open(list: File[]) {
    const { accepted, rejected } = filterFiles(list, manifest.accepts, false);
    setErrors(rejected);
    const f = accepted[0];
    if (!f) return;
    job.reset(); setFile(f); setDuration(0); setRange([0, 0]); setUrl(URL.createObjectURL(f));
  }

  const [start, end] = range;
  const isVideo = !!file && !file.type.startsWith("audio/");
  const seek = (t: number) => { if (media.current) media.current.currentTime = t; };
  const setStart = (t: number) => setRange(([, e]) => [Math.max(0, Math.min(t, e - 0.1)), e]);
  const setEnd = (t: number) => setRange(([s]) => [s, Math.min(duration, Math.max(t, s + 0.1))]);
  const playSelection = () => { const m = media.current; if (!m) return; m.currentTime = start; void m.play(); };

  if (job.state.status === "done") {
    return <ResultPanel outputs={job.state.outputs} inputBytes={file?.size ?? 0} toolId={manifest.id} onStartOver={() => { setFile(null); setUrl(undefined); job.reset(); }} />;
  }
  return (
    <>
      {!file && <DropZone accepts={manifest.accepts} multiple={false} onFiles={open} onReject={setErrors} />}
      {errors.length > 0 && <ul className="notice notice-warn" role="alert">{errors.map((r) => <li key={r.name + r.reason}><strong>{r.name}</strong>: {r.reason}</li>)}</ul>}
      {file && url && (
        <div className="trim">
          <p className="muted">{file.name} · <button type="button" className="link-btn" onClick={() => { setFile(null); setUrl(undefined); }}>Choose another file</button></p>
          {(() => {
            const props = {
              ref: media, src: url, controls: true, preload: "metadata" as const, className: isVideo ? "trim-video" : "trim-audio",
              // Browser-made recordings (screen/MediaRecorder WebM) don't store their length: seek to the end to find it.
              onLoadedMetadata: (e: React.SyntheticEvent<HTMLMediaElement>) => { const el = e.currentTarget; if (Number.isFinite(el.duration)) { setDuration(el.duration); setRange([0, el.duration]); } else el.currentTime = 1e101; },
              onDurationChange: (e: React.SyntheticEvent<HTMLMediaElement>) => { const el = e.currentTarget; if (Number.isFinite(el.duration) && el.duration > 0 && !duration) { setDuration(el.duration); setRange([0, el.duration]); el.currentTime = 0; } },
              onTimeUpdate: (e: React.SyntheticEvent<HTMLMediaElement>) => { const t = e.currentTarget.currentTime; setNow(t); if (t >= end && !e.currentTarget.paused && end < duration) e.currentTarget.pause(); },
              onError: () => setErrors([{ name: file.name, reason: "can't be played in this browser, so it can't be trimmed here." }]),
            };
            return isVideo ? <video {...props} playsInline /> : <audio {...props} />;
          })()}
          {duration > 0 && (
            <>
              <div className="trim-track" style={{ ["--s" as string]: `${(start / duration) * 100}%`, ["--e" as string]: `${(end / duration) * 100}%`, ["--n" as string]: `${(now / duration) * 100}%` }}>
                <input type="range" min={0} max={duration} step={0.05} value={start} aria-label="Start" onChange={(e) => { setStart(Number(e.target.value)); seek(Number(e.target.value)); }} />
                <input type="range" min={0} max={duration} step={0.05} value={end} aria-label="End" onChange={(e) => { setEnd(Number(e.target.value)); seek(Number(e.target.value)); }} />
              </div>
              <div className="trim-controls">
                <TimeField label="Start" value={start} onChange={setStart} />
                <button type="button" className="btn btn-secondary" onClick={() => setStart(now)}>Start here</button>
                <button type="button" className="btn btn-plain" onClick={playSelection}><Icon name="video" size={14} /> Play selection</button>
                <button type="button" className="btn btn-secondary" onClick={() => setEnd(now)}>End here</button>
                <TimeField label="End" value={end} onChange={setEnd} />
              </div>
              <p className="muted trim-summary">Keeping {fmtTime(end - start)} of {fmtTime(duration)}</p>
            </>
          )}
          {job.state.status === "error" && <p className="notice notice-error" role="alert"><Icon name="alert" size={16} /> {job.state.message}</p>}
          <div className="action-bar">
            {job.state.status === "running" ? <span className="muted">Trimming… {Math.round(job.state.progress * 100)}%</span> : (
              <button type="button" className="btn btn-primary btn-lg" disabled={!duration || (start <= 0.05 && end >= duration - 0.05)}
                onClick={() => { touchRecent(manifest.id).catch(() => {}); job.start([file], { start, end }); }}>Save trimmed {isVideo ? "video" : "audio"}</button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/** "1:23.4" ⇄ seconds. */
function TimeField({ label, value, onChange }: { label: string; value: number; onChange(v: number): void }) {
  const [text, setText] = useState(fmtTime(value));
  useEffect(() => setText(fmtTime(value)), [value]);
  const commit = () => {
    const m = text.trim().match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);
    if (m) onChange(Number(m[1] ?? 0) * 60 + Number(m[2])); else setText(fmtTime(value));
  };
  return <input className="text-input trim-time" aria-label={`${label} time`} value={text} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") commit(); }} />;
}
