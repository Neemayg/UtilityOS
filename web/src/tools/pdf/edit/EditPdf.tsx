"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ToolManifest } from "@/core/registry/types";
import { useJob } from "@/core/jobs/useJob";
import { createThumbnailer } from "@/core/thumbs/thumbnails";
import { takeHandoff } from "@/core/handoff/handoff";
import { addHistory } from "@/core/storage/history";
import { touchRecent } from "@/core/storage/prefs";
import { DropZone } from "@/ui/DropZone";
import { ResultPanel } from "@/ui/ResultPanel";
import { Icon } from "@/ui/icons";
import { filterFiles, type Rejection } from "@/ui/fileTypes";
import { CSS, type Edit, type EditColor } from "./types";
import { SignaturePad, type Signature } from "./SignaturePad";

type Tool = "select" | "text" | "highlight" | "draw" | "whiteout" | "sign";
type Item = Edit & { id: string };
interface PageView { url?: string; aspect?: number /* height / width */ }

const TOOLS: { id: Tool; label: string; icon: string; key: string }[] = [
  { id: "select", label: "Select", icon: "pointer", key: "v" },
  { id: "text", label: "Text", icon: "type", key: "t" },
  { id: "highlight", label: "Highlight", icon: "highlighter", key: "h" },
  { id: "draw", label: "Draw", icon: "pencil", key: "d" },
  { id: "whiteout", label: "White-out", icon: "eraser", key: "w" },
  { id: "sign", label: "Sign", icon: "signature", key: "s" },
];
const PALETTE: Record<"text" | "draw" | "highlight", EditColor[]> = { text: ["black", "blue", "red"], draw: ["black", "blue", "red"], highlight: ["yellow", "green", "blue"] };
const TEXT_SIZES = [{ label: "S", v: 10 / 595 }, { label: "M", v: 14 / 595 }, { label: "L", v: 20 / 595 }, { label: "XL", v: 30 / 595 }];
let seq = 0;
const nid = () => `e${seq++}`;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Edit PDF: add text, highlights, drawings, white-out and signatures on top of a PDF's pages. */
export function EditPdf({ manifest, initialTool = "select" }: { manifest: ToolManifest; initialTool?: Tool }) {
  const job = useJob(manifest.id);
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageView[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [past, setPast] = useState<Item[][]>([]);
  const [tool, setTool] = useState<Tool>(initialTool);
  const [colors, setColors] = useState({ text: "black" as EditColor, draw: "blue" as EditColor, highlight: "yellow" as EditColor });
  const [textSize, setTextSize] = useState(TEXT_SIZES[1]!.v);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Item | null>(null);
  const [signature, setSignature] = useState<Signature | null>(null);
  const [padOpen, setPadOpen] = useState(false);
  const [errors, setErrors] = useState<Rejection[]>([]);
  const thumbs = useRef<ReturnType<typeof createThumbnailer> | null>(null);
  const urls = useRef<string[]>([]);
  const drag = useRef<{ page: number; start: [number, number]; origin?: Item } | null>(null);

  useEffect(() => {
    const h = takeHandoff();
    if (h) open(h);
    return () => { thumbs.current?.dispose(); urls.current.forEach((u) => URL.revokeObjectURL(u)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function open(list: File[]) {
    const { accepted, rejected } = filterFiles(list, manifest.accepts, false);
    setErrors(rejected);
    const f = accepted[0];
    if (!f) return;
    thumbs.current?.dispose();
    thumbs.current = createThumbnailer();
    job.reset(); setFile(f); setItems([]); setPast([]); setPages([]); setSelected(null); setEditing(null);
    if (tool === "sign" && !signature) setPadOpen(true);
    thumbs.current.render(f, 1400, (n) => setPages(Array.from({ length: n }, () => ({}))), (p, blob) => {
      const url = URL.createObjectURL(blob);
      urls.current.push(url);
      setPages((ps) => ps.map((pv, i) => (i === p - 1 ? { ...pv, url } : pv)));
    }).then((r) => { if (!r.ok) { setErrors([{ name: f.name, reason: r.message }]); setFile(null); } });
  }

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const pastRef = useRef(past);
  pastRef.current = past;
  const commit = useCallback((next: Item[] | ((cur: Item[]) => Item[])) => {
    const cur = itemsRef.current;
    const value = typeof next === "function" ? next(cur) : next;
    itemsRef.current = value;
    setPast((p) => [...p.slice(-99), cur]);
    setItems(value);
  }, []);
  const undo = useCallback(() => {
    const p = pastRef.current;
    if (!p.length) return;
    setItems(p[p.length - 1]!); setPast(p.slice(0, -1)); setSelected(null); setEditing(null);
  }, []);
  const remove = useCallback((id: string) => { commit((cur) => cur.filter((i) => i.id !== id)); setSelected(null); setEditing(null); }, [commit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT");
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); undo(); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || !file) return;
      if ((e.key === "Delete" || e.key === "Backspace") && selected) { e.preventDefault(); remove(selected); return; }
      if (e.key === "Escape") { setSelected(null); setEditing(null); return; }
      const t = TOOLS.find((x) => x.key === e.key.toLowerCase());
      if (t) pickTool(t.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, undo, remove, file, signature]);

  function pickTool(t: Tool) {
    setTool(t); setSelected(null); setEditing(null);
    if (t === "sign" && !signature) setPadOpen(true);
  }

  const at = (e: React.PointerEvent, el: HTMLElement): [number, number] => {
    const r = el.getBoundingClientRect();
    return [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)];
  };

  /** Close the open text box (dropping it if empty). Returns true if one was open. */
  function finishEditing(): boolean {
    if (!editing) return false;
    const id = editing;
    setEditing(null);
    setItems((cur) => cur.filter((i) => !(i.id === id && i.kind === "text" && !i.text.trim())));
    return true;
  }

  function onDown(e: React.PointerEvent<HTMLDivElement>, page: number) {
    if (e.button !== 0) return;
    // Keep focus where we put it (the browser would otherwise blur a just-created text box).
    e.preventDefault();
    if (finishEditing() && tool === "text") return; // first click outside a text box just closes it
    const p = at(e, e.currentTarget);
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-edit-id]");
    if (tool === "select" || (target && tool !== "draw")) {
      if (!target) { setSelected(null); setEditing(null); return; }
      const id = target.dataset.editId!;
      setSelected(id);
      const origin = items.find((i) => i.id === id);
      if (origin && editing !== id) { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { page, start: p, origin }; }
      return;
    }
    setSelected(null); setEditing(null);
    if (tool === "text") {
      const it: Item = { id: nid(), kind: "text", page, x: p[0], y: Math.max(0, p[1] - textSize * 0.7 / (pages[page]?.aspect ?? 1.414)), text: "", size: textSize, color: colors.text };
      commit((cur) => [...cur, it]); setSelected(it.id); setEditing(it.id);
      return;
    }
    if (tool === "sign") {
      if (!signature) { setPadOpen(true); return; }
      const aspect = pages[page]?.aspect ?? 1.414;
      const w = 0.28, h = (w / signature.aspect) / aspect;
      const it: Item = { id: nid(), kind: "image", page, x: clamp(p[0] - w / 2), y: clamp(p[1] - h / 2), w, h, png: signature.png };
      commit((cur) => [...cur, it]); setSelected(it.id); setTool("select");
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { page, start: p };
    if (tool === "draw") setDraft({ id: nid(), kind: "ink", page, points: [p], width: 2.2 / 595, color: colors.draw });
    else setDraft(tool === "highlight"
      ? { id: nid(), kind: "highlight", page, x: p[0], y: p[1], w: 0, h: 0, color: colors.highlight }
      : { id: nid(), kind: "whiteout", page, x: p[0], y: p[1], w: 0, h: 0 });
  }

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    const p = at(e, e.currentTarget);
    if (d.origin) {
      const dx = p[0] - d.start[0], dy = p[1] - d.start[1];
      setItems((cur) => cur.map((i) => (i.id === d.origin!.id ? moved(d.origin!, dx, dy) : i)));
      return;
    }
    setDraft((dr) => {
      if (!dr) return dr;
      if (dr.kind === "ink") return { ...dr, points: [...dr.points, p] };
      if (dr.kind === "highlight" || dr.kind === "whiteout") {
        return { ...dr, x: Math.min(d.start[0], p[0]), y: Math.min(d.start[1], p[1]), w: Math.abs(p[0] - d.start[0]), h: Math.abs(p[1] - d.start[1]) };
      }
      return dr;
    });
  }

  function onUp() {
    const d = drag.current;
    drag.current = null;
    if (d?.origin) {
      // Record the move as one undo step (the live drag mutated items without history).
      const before = d.origin, cur = itemsRef.current;
      if (cur.find((i) => i.id === before.id) !== before) setPast((p) => [...p.slice(-99), cur.map((i) => (i.id === before.id ? before : i))]);
      return;
    }
    if (!draft) return;
    const keep = draft.kind === "ink" ? draft.points.length > 0 : "w" in draft && draft.w > 0.005 && draft.h > 0.003;
    if (keep) commit((cur) => [...cur, draft]);
    setDraft(null);
  }

  useEffect(() => {
    const s = job.state;
    if (s.status !== "done" && s.status !== "error") return;
    addHistory({ toolId: manifest.id, at: Date.now(), inputs: file ? [{ name: file.name, size: file.size }] : [], outputs: s.status === "done" ? s.outputs.map((o) => ({ name: o.name, size: o.data.size })) : [], status: s.status === "done" ? "ok" : "error", ...(s.status === "error" ? { error: s.message } : {}) }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.state]);

  if (job.state.status === "done") {
    return <ResultPanel outputs={job.state.outputs} inputBytes={file?.size ?? 0} toolId={manifest.id}
      onStartOver={() => { setFile(null); setPages([]); setItems([]); setPast([]); job.reset(); }} />;
  }

  const sel = items.find((i) => i.id === selected);
  const colorKey: "text" | "draw" | "highlight" | null = sel ? (sel.kind === "text" ? "text" : sel.kind === "ink" ? "draw" : sel.kind === "highlight" ? "highlight" : null)
    : tool === "text" || tool === "draw" || tool === "highlight" ? tool : null;
  const currentColor = sel && "color" in sel ? sel.color : colorKey ? colors[colorKey] : null;
  const setColor = (c: EditColor) => {
    if (sel && "color" in sel) commit((cur) => cur.map((i) => (i.id === sel.id ? ({ ...i, color: c } as Item) : i)));
    if (colorKey) setColors((cs) => ({ ...cs, [colorKey]: c }));
  };
  const showSize = (sel?.kind === "text") || (!sel && tool === "text");
  const currentSize = sel?.kind === "text" ? sel.size : textSize;
  const running = job.state.status === "running";
  const effective = items.filter((i) => i.kind !== "text" || i.text.trim());

  return (
    <>
      {!file && <DropZone accepts={manifest.accepts} multiple={false} onFiles={open} onReject={setErrors} />}
      {errors.length > 0 && <ul className="notice notice-warn" role="alert">{errors.map((r) => <li key={r.name + r.reason}><strong>{r.name}</strong>: {r.reason}</li>)}</ul>}
      {file && (
        <>
          <div className="editor-toolbar" role="toolbar" aria-label="Editing tools">
            <div className="editor-tools">
              {TOOLS.map((t) => (
                <button key={t.id} type="button" className="editor-tool" aria-pressed={tool === t.id} title={`${t.label} (${t.key.toUpperCase()})`} onClick={() => pickTool(t.id)}>
                  <Icon name={t.icon} size={16} /><span>{t.label}</span>
                </button>
              ))}
            </div>
            <div className="editor-props">
              {colorKey && PALETTE[colorKey].map((c) => (
                <button key={c} type="button" className="swatch" style={{ background: CSS[c] }} aria-label={`Colour ${c}`} aria-pressed={currentColor === c} onClick={() => setColor(c)} />
              ))}
              {showSize && (
                <div className="segmented" role="radiogroup" aria-label="Text size">
                  {TEXT_SIZES.map((s) => (
                    <button key={s.label} type="button" role="radio" aria-checked={Math.abs(currentSize - s.v) < 1e-6}
                      onClick={() => { setTextSize(s.v); if (sel?.kind === "text") commit((cur) => cur.map((i) => (i.id === sel.id ? { ...i, size: s.v } : i))); }}>{s.label}</button>
                  ))}
                </div>
              )}
              {tool === "sign" && signature && <button type="button" className="btn btn-plain" onClick={() => setPadOpen(true)}>New signature</button>}
              <button type="button" className="icon-btn" aria-label="Undo" title="Undo (⌘Z)" disabled={!past.length} onClick={undo}><Icon name="undo" size={16} /></button>
              <button type="button" className="icon-btn" aria-label="Delete selected" title="Delete" disabled={!sel} onClick={() => sel && remove(sel.id)}><Icon name="trash" size={16} /></button>
            </div>
          </div>
          <p className="muted editor-hint">{hint(tool, !!signature)} <span className="editor-file">· {file.name} · <button type="button" className="link-btn" onClick={() => { setFile(null); setPages([]); setItems([]); setPast([]); }}>Choose another PDF</button></span></p>
          <div className="editor-pages">
            {pages.map((pv, page) => (
              <div key={page} className="editor-page" data-testid="editor-page" style={{ aspectRatio: pv.aspect ? `1 / ${pv.aspect}` : "1 / 1.414" }}>
                {pv.url ? <img src={pv.url} alt={`Page ${page + 1}`} draggable={false} onLoad={(e) => { const im = e.currentTarget; setPages((ps) => ps.map((x, i) => (i === page ? { ...x, aspect: im.naturalHeight / im.naturalWidth } : x))); }} />
                  : <span className="page-thumb-loading" />}
                <div className={`editor-overlay tool-${tool}`} data-testid="editor-overlay" onPointerDown={(e) => onDown(e, page)} onMouseDown={(e) => e.preventDefault()} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
                  <InkLayer items={[...items, ...(draft ? [draft] : [])].filter((i) => i.page === page && i.kind === "ink")} aspect={pv.aspect ?? 1.414} selected={selected} />
                  {[...items, ...(draft && draft.kind !== "ink" ? [draft] : [])].filter((i) => i.page === page && i.kind !== "ink").map((it) => (
                    <EditView key={it.id} item={it} selected={it.id === selected} editing={it.id === editing}
                      onStartEdit={() => { setSelected(it.id); setEditing(it.id); }}
                      onText={(text) => setItems((cur) => cur.map((i) => (i.id === it.id ? { ...i, text } as Item : i)))}
                      onDoneEdit={() => { setEditing(null); setItems((cur) => cur.filter((i) => !(i.id === it.id && i.kind === "text" && !i.text.trim()))); }}
                      onResize={(w, h) => setItems((cur) => cur.map((i) => (i.id === it.id ? { ...i, w, h } as Item : i)))} />
                  ))}
                </div>
                <span className="editor-page-num">{page + 1}</span>
              </div>
            ))}
          </div>
          {job.state.status === "error" && <p className="notice notice-error" role="alert"><Icon name="alert" size={16} /> {job.state.message}</p>}
          <div className="action-bar editor-actions">
            <span className="muted">{effective.length ? `${effective.length} change${effective.length === 1 ? "" : "s"}` : "No changes yet"}</span>
            {running ? <span className="muted">Saving…</span> : (
              <button type="button" className="btn btn-primary btn-lg" disabled={!effective.length}
                onClick={() => { setEditing(null); touchRecent(manifest.id).catch(() => {}); job.start([file], { edits: effective.map(({ id: _id, ...e }) => e) }); }}>
                Save PDF
              </button>
            )}
          </div>
        </>
      )}
      {padOpen && <SignaturePad onCancel={() => { setPadOpen(false); if (!signature) setTool("select"); }}
        onDone={(s) => { if (signature) URL.revokeObjectURL(signature.url); setSignature(s); setPadOpen(false); setTool("sign"); }} />}
    </>
  );
}

function hint(tool: Tool, hasSig: boolean): string {
  switch (tool) {
    case "select": return "Click something you added to select it, drag to move it, Delete to remove it.";
    case "text": return "Click where you want to type.";
    case "highlight": return "Drag over the area to highlight.";
    case "draw": return "Draw with your mouse or trackpad.";
    case "whiteout": return "Drag over something to cover it with white.";
    case "sign": return hasSig ? "Click where your signature should go." : "Create your signature first.";
  }
}

function moved(it: Item, dx: number, dy: number): Item {
  if (it.kind === "ink") return { ...it, points: it.points.map(([x, y]) => [clamp(x + dx), clamp(y + dy)] as [number, number]) };
  const w = "w" in it ? it.w : 0, h = "h" in it ? it.h : 0;
  return { ...it, x: Math.min(1 - w, Math.max(0, it.x + dx)), y: Math.min(1 - h, Math.max(0, it.y + dy)) };
}

function InkLayer({ items, aspect, selected }: { items: Item[]; aspect: number; selected: string | null }) {
  const H = 1000 * aspect;
  return (
    <svg className="ink-layer" viewBox={`0 0 1000 ${H}`} preserveAspectRatio="none" aria-hidden="true">
      {items.map((it) => it.kind === "ink" && (
        <polyline key={it.id} data-edit-id={it.id} className={it.id === selected ? "is-selected" : undefined}
          points={it.points.map(([x, y]) => `${x * 1000},${y * H}`).join(" ")}
          fill="none" stroke={CSS[it.color]} strokeWidth={Math.max(1.5, it.width * 1000)} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

function EditView({ item, selected, editing, onStartEdit, onText, onDoneEdit, onResize }: {
  item: Item; selected: boolean; editing: boolean;
  onStartEdit(): void; onText(t: string): void; onDoneEdit(): void; onResize(w: number, h: number): void;
}) {
  const cls = `edit-item edit-${item.kind}${selected ? " is-selected" : ""}`;
  if (item.kind === "text") {
    const style = { left: `${item.x * 100}%`, top: `${item.y * 100}%`, fontSize: `${item.size * 100}cqw`, color: CSS[item.color] };
    return editing ? (
      <textarea className={`${cls} is-editing`} style={style} autoFocus aria-label="Text" value={item.text} rows={Math.max(1, item.text.split("\n").length)}
        cols={Math.max(4, ...item.text.split("\n").map((l) => l.length + 1))}
        onPointerDown={(e) => e.stopPropagation()} onChange={(e) => onText(e.target.value)} onBlur={onDoneEdit}
        onKeyDown={(e) => { if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) e.currentTarget.blur(); }} />
    ) : (
      <div className={cls} style={style} data-edit-id={item.id} onDoubleClick={onStartEdit}>{item.text || " "}</div>
    );
  }
  if (item.kind === "ink") return null;
  const box = { left: `${item.x * 100}%`, top: `${item.y * 100}%`, width: `${item.w * 100}%`, height: `${item.h * 100}%` };
  const handle = selected && (item.kind === "image" || item.kind === "highlight" || item.kind === "whiteout") && (
    <span className="resize-handle" aria-hidden="true" onPointerDown={(e) => {
      e.stopPropagation();
      const page = (e.currentTarget.closest(".editor-overlay") as HTMLElement).getBoundingClientRect();
      const ratio = item.h / item.w;
      const move = (ev: PointerEvent) => {
        const w = Math.max(0.02, Math.min(1 - item.x, (ev.clientX - page.left) / page.width - item.x));
        const h = item.kind === "image" ? w * ratio : Math.max(0.01, Math.min(1 - item.y, (ev.clientY - page.top) / page.height - item.y));
        onResize(w, h);
      };
      const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
      window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    }} />
  );
  if (item.kind === "image") return <div className={cls} style={box} data-edit-id={item.id}><SigImg png={item.png} />{handle}</div>;
  if (item.kind === "highlight") return <div className={cls} style={{ ...box, background: CSS[item.color] }} data-edit-id={item.id}>{handle}</div>;
  return <div className={cls} style={box} data-edit-id={item.id}>{handle}</div>;
}

function SigImg({ png }: { png: Uint8Array }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const u = URL.createObjectURL(new Blob([png.slice()], { type: "image/png" }));
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [png]);
  return url ? <img src={url} alt="Signature" draggable={false} /> : null;
}
