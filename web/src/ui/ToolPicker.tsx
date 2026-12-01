"use client";
import { useRouter } from "next/navigation";
import { toolsAccepting } from "@/core/registry/registry";
import { setHandoff } from "@/core/handoff/handoff";
import { typeOf } from "./fileTypes";
import { Icon } from "./icons";

/** Sheet listing tools that can take the given files; picking one carries the files over. */
export function ToolPicker({ files, onClose, excludeId }: { files: File[]; onClose(): void; excludeId?: string }) {
  const router = useRouter();
  const tools = toolsAccepting(files.map((f) => ({ type: typeOf(f) }))).filter((t) => t.id !== excludeId);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Choose a tool" onClick={(e) => e.stopPropagation()}>
        <h2 className="sheet-title">What do you want to do with {files.length} {files.length === 1 ? "file" : "files"}?</h2>
        {tools.length === 0 ? (
          <p className="muted">No tool accepts {files.length === 1 ? "this file" : "these files"} yet.</p>
        ) : (
          <ul className="picker-list">
            {tools.map((t) => (
              <li key={t.id}>
                <button type="button" className="picker-item" onClick={() => { setHandoff(files); router.push(`/${t.slug}/`); }}>
                  <span className={`tile-icon cat-${t.category}`}><Icon name={t.icon} size={18} /></span>
                  <span><strong>{t.name}</strong><span className="muted"> {t.description}</span></span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="btn btn-plain sheet-close" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
