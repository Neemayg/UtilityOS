"use client";
import { useEffect, useRef, useState } from "react";
import type { ToolManifest } from "@/core/registry/types";
import { DropZone } from "@/ui/DropZone";
import { Icon } from "@/ui/icons";
import { formatBytes } from "@/ui/fileTypes";
import { takeHandoff } from "@/core/handoff/handoff";
import { addHistory } from "@/core/storage/history";
import { touchRecent } from "@/core/storage/prefs";
import type { Rejection } from "@/ui/fileTypes";

/** Word's Symbol/Wingdings bullets use private-use code points that web fonts don't have. */
const SYMBOL_MAP: Record<string, string> = { "\uF0B7": "•", "\uF0A7": "▪", "\uF0D8": "➢", "\uF076": "❖", "\uF0FC": "✓", "\uF0E0": "→", "\uF06E": "■", "\uF0A8": "□", "\uF0B2": "◆", "\uF0D2": "◦" };

function fixSymbolBullets(doc: Document): void {
  // List bullets are generated as CSS `content`, either as raw characters or escapes like "\f0b7".
  for (const style of Array.from(doc.querySelectorAll("style"))) {
    const css = style.textContent ?? "";
    const fixed = css
      .replace(/[\uF000-\uF0FF]/g, (c) => SYMBOL_MAP[c] ?? "•")
      .replace(/\\f0([0-9a-f]{2})\s?/gi, (_m, hex: string) => {
        const ch = SYMBOL_MAP[String.fromCharCode(0xf000 + parseInt(hex, 16))] ?? "•";
        return `\\${ch.codePointAt(0)!.toString(16)} `;
      });
    if (fixed !== css) style.textContent = fixed;
  }
  const re = /[\uF000-\uF0FF]/g;
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeValue && re.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(re, (c) => SYMBOL_MAP[c] ?? "•");
  }
}

const PRINT_CSS = `
  html, body { margin: 0; background: #e5e5ea; }
  .docx-wrapper { padding: 24px !important; }
  @media print {
    html, body { background: none; }
    .docx-wrapper { background: none !important; padding: 0 !important; display: block !important; }
    .docx-wrapper > section.docx { box-shadow: none !important; margin: 0 !important; break-after: page; }
  }`;

/** Word → PDF: renders the .docx in an isolated frame, then uses the browser's "Save as PDF" for real, selectable text. */
export function WordToPdf({ manifest }: { manifest: ToolManifest }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<"idle" | "rendering" | "ready" | "error">("idle");
  const [error, setError] = useState("");
  const [rejected, setRejected] = useState<Rejection[]>([]);

  useEffect(() => { const h = takeHandoff(); if (h?.[0]) setFile(h[0]); }, []);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    setState("rendering");
    (async () => {
      const doc = frame.current?.contentDocument;
      if (!doc) return;
      doc.open();
      doc.write(`<!doctype html><html><head><meta charset="utf-8"><title></title><style>${PRINT_CSS}</style></head><body></body></html>`);
      doc.close();
      try {
        const { renderAsync } = await import("docx-preview");
        await renderAsync(await file.arrayBuffer(), doc.body, doc.head, {
          inWrapper: true, hideWrapperOnPrint: true, breakPages: true, ignoreLastRenderedPageBreak: false,
          experimental: true, renderHeaders: true, renderFooters: true, renderFootnotes: true, renderEndnotes: true,
          renderComments: false, renderChanges: false, useBase64URL: false,
        });
        if (cancelled) return;
        fixSymbolBullets(doc);
        // Match the printed page size to the document's first section (e.g. 21cm × 29.7cm),
        // and scale the on-screen preview so a whole page fits the frame width.
        const section = doc.querySelector<HTMLElement>("section.docx");
        if (section) {
          const style = doc.createElement("style");
          const frameW = frame.current?.clientWidth ?? 800;
          const zoom = Math.min(1, (frameW - 24) / (section.offsetWidth + 48));
          style.textContent = `@page { size: ${section.style.width || "auto"} ${section.style.minHeight || ""}; margin: 0; }
            @media screen { .docx-wrapper { zoom: ${zoom.toFixed(3)}; } }`;
          doc.head.appendChild(style);
        }
        doc.title = file.name.replace(/\.docx$/i, "") + " (converted)";
        setState("ready");
      } catch (e) {
        console.error("[UtilityOS word-to-pdf]", e);
        if (!cancelled) { setError(`“${file.name}” couldn't be opened. Make sure it's a .docx file (Word 2007 or later).`); setState("error"); }
      }
    })();
    return () => { cancelled = true; };
  }, [file]);

  function savePdf() {
    if (!file) return;
    touchRecent(manifest.id).catch(() => {});
    addHistory({ toolId: manifest.id, at: Date.now(), inputs: [{ name: file.name, size: file.size }], outputs: [{ name: `${frame.current?.contentDocument?.title ?? "document"}.pdf`, size: 0 }], status: "ok", label: "sent to Save as PDF" }).catch(() => {});
    frame.current?.contentWindow?.focus();
    frame.current?.contentWindow?.print();
  }

  return (
    <>
      {!file ? (
        <DropZone accepts={manifest.accepts} multiple={false} onFiles={(f) => { setRejected([]); setFile(f[0] ?? null); }} onReject={setRejected} />
      ) : (
        <ul className="file-list" aria-label="Files">
          <li className="file-row" data-testid="file-row">
            <div className="thumb thumb-icon"><Icon name="file-text" size={20} /></div>
            <div className="file-meta"><span className="file-name">{file.name}</span><span className="file-size">{formatBytes(file.size)}</span></div>
            <button type="button" className="icon-btn" aria-label={`Remove ${file.name}`} onClick={() => { setFile(null); setState("idle"); }}><Icon name="x" size={16} /></button>
          </li>
        </ul>
      )}
      {rejected.length > 0 && <ul className="notice notice-warn" role="alert">{rejected.map((r) => <li key={r.name}><strong>{r.name}</strong>: {r.reason}</li>)}</ul>}
      {state === "error" && <p className="notice notice-error" role="alert"><Icon name="alert" size={16} /> {error}</p>}
      <iframe ref={frame} title="Document preview" className="doc-preview" hidden={!file || state === "error"} sandbox="allow-same-origin allow-modals" />
      {state === "rendering" && <p className="muted" role="status">Preparing preview…</p>}
      {state === "ready" && (
        <>
          <p className="notice notice-block">In the print window, choose <strong>Save as PDF</strong> as the destination. Text stays selectable. Complex layouts may differ slightly from Word — for an exact copy use Word&apos;s own Save as PDF.</p>
          <div className="action-bar"><button type="button" className="btn btn-primary btn-lg" onClick={savePdf}>Save as PDF</button></div>
        </>
      )}
    </>
  );
}
