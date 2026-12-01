"use client";
import { useState } from "react";
import type { OutputFile } from "@/core/registry/types";
import { saveOutputs } from "@/core/output/save";
import { formatBytes } from "./fileTypes";
import { Icon } from "./icons";
import { ToolPicker } from "./ToolPicker";

interface Props { outputs: OutputFile[]; inputBytes: number; toolId: string; onStartOver(): void }

export function ResultPanel({ outputs, inputBytes, toolId, onStartOver }: Props) {
  const [saved, setSaved] = useState<null | "folder" | "downloaded">(null);
  const [picking, setPicking] = useState(false);
  const outBytes = outputs.reduce((s, o) => s + o.data.size, 0);
  const asFiles = () => outputs.map((o) => new File([o.data], o.name, { type: o.type }));
  return (
    <section className="result" aria-live="polite">
      <div className="result-head">
        <span className="result-check"><Icon name="check" size={18} /></span>
        <div>
          <h2 className="result-title">Done</h2>
          <p className="muted">{formatBytes(inputBytes)} → {formatBytes(outBytes)}</p>
        </div>
      </div>
      <ul className="result-files">
        {outputs.map((o) => (
          <li key={o.name}>
            <Icon name="file-text" size={16} /> <span className="file-name">{o.name}</span> <span className="muted">{formatBytes(o.data.size)}</span>
            {o.note && <span className="result-note">{o.note}</span>}
          </li>
        ))}
      </ul>
      <div className="result-actions">
        <button type="button" className="btn btn-primary" onClick={async () => setSaved(await saveOutputs(outputs))}>
          <Icon name="download" size={16} /> {outputs.length > 3 ? "Download ZIP" : "Download"}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => setPicking(true)}>Use in another tool</button>
        <button type="button" className="btn btn-plain" onClick={onStartOver}>Start over</button>
      </div>
      {saved && <p className="muted result-saved">{saved === "folder" ? "Saved to your UtilityOS folder." : "Saved to your downloads."}</p>}
      {picking && <ToolPicker files={asFiles()} excludeId={toolId} onClose={() => setPicking(false)} />}
    </section>
  );
}
