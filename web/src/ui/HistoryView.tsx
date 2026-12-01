"use client";
import "@/tools";
import Link from "next/link";
import { useEffect, useState } from "react";
import { listHistory, pruneHistory, clearHistory } from "@/core/storage/history";
import type { HistoryEntry } from "@/core/storage/db";
import { toolById } from "@/core/registry/registry";
import { formatBytes } from "./fileTypes";
import { Icon } from "./icons";

const fmt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function HistoryView() {
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null);
  const load = () => listHistory().then(setEntries);
  useEffect(() => { pruneHistory().finally(load); }, []);

  return (
    <main className="page">
      <div className="page-head">
        <h1>History</h1>
        {entries && entries.length > 0 && <button type="button" className="btn btn-plain" onClick={() => clearHistory().then(load)}>Clear history</button>}
      </div>
      <p className="muted">History is kept for 30 days on this device only. File contents are never stored.</p>
      {entries?.length === 0 && <p className="empty">Nothing yet. Files you process will be listed here.</p>}
      {entries && entries.length > 0 && (
        <ul className="group history-list">
          {entries.map((e) => {
            const tool = toolById(e.toolId);
            return (
              <li key={e.id} className="group-row history-row" data-testid="history-row">
                <span className={`tile-icon cat-${tool?.category ?? "pdf"}`}><Icon name={tool?.icon ?? "file"} size={16} /></span>
                <div className="history-main">
                  <div className="history-title"><strong>{tool?.name ?? e.toolId}{e.label ? ` · ${e.label}` : ""}</strong><span className="muted">{fmt.format(e.at)}</span></div>
                  <div className="muted history-files">
                    {e.inputs.map((f) => f.name).join(", ")}
                    {e.status === "ok"
                      ? <> → {e.outputs.map((f) => (f.size > 0 ? `${f.name} (${formatBytes(f.size)})` : f.name)).join(", ")}</>
                      : <span className="history-error"> — failed: {e.error}</span>}
                  </div>
                </div>
                {tool && <Link className="btn btn-secondary" href={`/${tool.slug}/`}>Open tool</Link>}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
