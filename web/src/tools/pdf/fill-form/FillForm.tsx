"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { ToolManifest } from "@/core/registry/types";
import { useJob } from "@/core/jobs/useJob";
import { takeHandoff, setHandoff } from "@/core/handoff/handoff";
import { addHistory } from "@/core/storage/history";
import { touchRecent } from "@/core/storage/prefs";
import { DropZone } from "@/ui/DropZone";
import { ResultPanel } from "@/ui/ResultPanel";
import { Icon } from "@/ui/icons";
import { filterFiles, type Rejection } from "@/ui/fileTypes";
import type { FieldInfo, FieldValue } from "./fields";

/** Fill PDF form: lists the PDF's fillable fields as a normal web form. */
export function FillForm({ manifest }: { manifest: ToolManifest }) {
  const job = useJob(manifest.id);
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [fields, setFields] = useState<FieldInfo[] | null>(null);
  const [values, setValues] = useState<Record<string, FieldValue>>({});
  const [flatten, setFlatten] = useState(false);
  const [errors, setErrors] = useState<Rejection[]>([]);
  const [reading, setReading] = useState(false);

  useEffect(() => { const h = takeHandoff(); if (h) open(h); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function open(list: File[]) {
    const { accepted, rejected } = filterFiles(list, manifest.accepts, false);
    setErrors(rejected);
    const f = accepted[0];
    if (!f) return;
    job.reset(); setFile(f); setFields(null); setValues({}); setReading(true);
    try {
      const [{ loadPdf }, { listFields }] = await Promise.all([import("../_shared/loadPdf"), import("./fields")]);
      const list = listFields(await loadPdf(f));
      setFields(list);
      setValues(Object.fromEntries(list.filter((x) => x.type !== "other").map((x) => [x.name, x.value])));
    } catch (e) {
      setErrors([{ name: f.name, reason: e instanceof Error ? e.message.replace(/^“.*?” /, "") : "couldn't be read." }]);
      setFile(null);
    } finally { setReading(false); }
  }

  const fillable = useMemo(() => (fields ?? []).filter((f) => f.type !== "other"), [fields]);
  const byPage = useMemo(() => {
    const groups = new Map<number | null, FieldInfo[]>();
    fillable.forEach((f) => groups.set(f.page, [...(groups.get(f.page) ?? []), f]));
    return [...groups.entries()].sort(([a], [b]) => (a ?? 1e9) - (b ?? 1e9));
  }, [fillable]);

  useEffect(() => {
    const s = job.state;
    if (s.status !== "done" && s.status !== "error") return;
    addHistory({ toolId: manifest.id, at: Date.now(), inputs: file ? [{ name: file.name, size: file.size }] : [], outputs: s.status === "done" ? s.outputs.map((o) => ({ name: o.name, size: o.data.size })) : [], status: s.status === "done" ? "ok" : "error", ...(s.status === "error" ? { error: s.message } : {}) }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.state]);

  if (job.state.status === "done") {
    return <ResultPanel outputs={job.state.outputs} inputBytes={file?.size ?? 0} toolId={manifest.id} onStartOver={() => { setFile(null); setFields(null); job.reset(); }} />;
  }
  const set = (name: string, v: FieldValue) => setValues((cur) => ({ ...cur, [name]: v }));
  const running = job.state.status === "running";

  return (
    <>
      {!file && <DropZone accepts={manifest.accepts} multiple={false} onFiles={open} onReject={setErrors} />}
      {errors.length > 0 && <ul className="notice notice-warn" role="alert">{errors.map((r) => <li key={r.name + r.reason}><strong>{r.name}</strong>: {r.reason}</li>)}</ul>}
      {reading && <p className="muted" role="status">Reading form…</p>}
      {file && fields && fillable.length === 0 && (
        <div className="notice" role="status">
          <p><strong>{file.name}</strong> has no fillable fields{fields.length ? " that can be filled in here" : ""}.</p>
          <p className="muted">You can still type on it with Edit PDF.</p>
          <div className="action-bar" style={{ justifyContent: "flex-start" }}>
            <button type="button" className="btn btn-primary" onClick={() => { setHandoff([file]); router.push("/edit-pdf/"); }}>Open in Edit PDF</button>
            <button type="button" className="btn btn-plain" onClick={() => { setFile(null); setFields(null); }}>Choose another PDF</button>
          </div>
        </div>
      )}
      {file && fillable.length > 0 && (
        <form className="fill-form" onSubmit={(e) => { e.preventDefault(); touchRecent(manifest.id).catch(() => {}); job.start([file], { values, flatten }); }}>
          <p className="muted">{fillable.length} field{fillable.length === 1 ? "" : "s"} in <strong>{file.name}</strong> · <button type="button" className="link-btn" onClick={() => { setFile(null); setFields(null); }}>Choose another PDF</button></p>
          {byPage.map(([page, list]) => (
            <fieldset key={String(page)} className="fill-group">
              <legend>{page === null ? "Other fields" : `Page ${page + 1}`}</legend>
              {list.map((f) => <FieldInput key={f.name} field={f} value={values[f.name] ?? f.value} onChange={(v) => set(f.name, v)} />)}
            </fieldset>
          ))}
          <label className="check-row"><input type="checkbox" checked={flatten} onChange={(e) => setFlatten(e.target.checked)} /> Flatten — make the answers part of the page so they can&apos;t be changed</label>
          {job.state.status === "error" && <p className="notice notice-error" role="alert"><Icon name="alert" size={16} /> {job.state.message}</p>}
          <div className="action-bar">
            {running ? <span className="muted">Saving…</span> : <button type="submit" className="btn btn-primary btn-lg">Save filled PDF</button>}
          </div>
        </form>
      )}
    </>
  );
}

function FieldInput({ field: f, value, onChange }: { field: FieldInfo; value: FieldValue; onChange(v: FieldValue): void }) {
  const id = `f-${f.name}`;
  const label = <span className="fill-label">{f.label}{f.label !== f.name && <span className="fill-name" title={f.name}>{f.name}</span>}</span>;
  if (f.type === "checkbox") {
    return <label className="fill-row check-row" htmlFor={id}><input id={id} type="checkbox" disabled={f.readOnly} checked={value === true} onChange={(e) => onChange(e.target.checked)} />{label}</label>;
  }
  return (
    <div className="fill-row">
      <label htmlFor={id}>{label}</label>
      {f.type === "text" && (f.multiline
        ? <textarea id={id} className="text-input" rows={3} disabled={f.readOnly} maxLength={f.maxLength} value={String(value)} onChange={(e) => onChange(e.target.value)} />
        : <input id={id} className="text-input" disabled={f.readOnly} maxLength={f.maxLength} value={String(value)} onChange={(e) => onChange(e.target.value)} />)}
      {(f.type === "dropdown" || f.type === "radio") && (
        <select id={id} className="select" disabled={f.readOnly} value={String(value)} onChange={(e) => onChange(e.target.value)}>
          <option value="">—</option>
          {f.options!.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      )}
      {f.type === "list" && (
        <select id={id} className="select" multiple disabled={f.readOnly} value={value as string[]} onChange={(e) => onChange([...e.target.selectedOptions].map((o) => o.value))}>
          {f.options!.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      )}
    </div>
  );
}
