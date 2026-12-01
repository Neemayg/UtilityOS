"use client";
import { useEffect, useRef, useState } from "react";
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, rectSortingStrategy, arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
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
import type { PageRef } from "./options";

interface Item extends PageRef { id: string; thumb?: string }
let seq = 0;

function Tile({ item, index, count, fileName, onRotate, onDelete, onMove }: {
  item: Item; index: number; count: number; fileName: string;
  onRotate(d: number): void; onDelete(): void; onMove(to: number): void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const label = `Page ${index + 1}`;
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`page-tile${isDragging ? " is-dragging" : ""}`} data-testid="page-tile">
      <div className="page-thumb" {...attributes} {...listeners} aria-label={`${label}, from ${fileName} page ${item.page + 1}. Drag to move.`}>
        {item.thumb
          ? <img src={item.thumb} alt="" style={{ transform: `rotate(${item.rotate}deg)${item.rotate % 180 ? " scale(0.75)" : ""}` }} />
          : <span className="page-thumb-loading" />}
      </div>
      <div className="page-tile-bar">
        <span className="page-num">{index + 1}</span>
        <button type="button" className="icon-btn" aria-label={`Move ${label} left`} disabled={index === 0} onClick={() => onMove(index - 1)}><Icon name="up" size={14} className="rot-270" /></button>
        <button type="button" className="icon-btn" aria-label={`Move ${label} right`} disabled={index === count - 1} onClick={() => onMove(index + 1)}><Icon name="down" size={14} className="rot-270" /></button>
        <button type="button" className="icon-btn" aria-label={`Rotate ${label}`} onClick={() => onRotate(90)}><Icon name="rotate" size={14} /></button>
        <button type="button" className="icon-btn" aria-label={`Delete ${label}`} onClick={onDelete}><Icon name="x" size={14} /></button>
      </div>
    </li>
  );
}

/** Organize PDF: a thumbnail grid to reorder, rotate and delete pages across one or more PDFs. */
export function OrganizePdf({ manifest }: { manifest: ToolManifest }) {
  const job = useJob(manifest.id);
  const [files, setFiles] = useState<File[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [errors, setErrors] = useState<Rejection[]>([]);
  const thumbsRef = useRef<ReturnType<typeof createThumbnailer> | null>(null);
  const urls = useRef<string[]>([]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  useEffect(() => {
    thumbsRef.current = createThumbnailer();
    const h = takeHandoff();
    if (h) addFiles(h);
    return () => { thumbsRef.current?.dispose(); urls.current.forEach((u) => URL.revokeObjectURL(u)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addFiles(list: File[]) {
    const { accepted, rejected } = filterFiles(list, manifest.accepts, true);
    setErrors(rejected);
    if (!accepted.length) return;
    job.reset();
    setFiles((cur) => {
      accepted.forEach((f, k) => {
        const fileIndex = cur.length + k;
        const ids: string[] = [];
        thumbsRef.current!.render(f, 180,
          (n) => {
            for (let p = 0; p < n; p++) ids.push(`p${seq++}`);
            setItems((its) => [...its, ...ids.map((id, p) => ({ id, file: fileIndex, page: p, rotate: 0 }))]);
          },
          (page, blob) => {
            const url = URL.createObjectURL(blob);
            urls.current.push(url);
            setItems((its) => its.map((it) => (it.id === ids[page - 1] ? { ...it, thumb: url } : it)));
          },
        ).then((r) => { if (!r.ok) setErrors((e) => [...e, { name: f.name, reason: r.message }]); });
      });
      return [...cur, ...accepted];
    });
  }

  const move = (from: number, to: number) => setItems((its) => arrayMove(its, from, to));
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setItems((its) => arrayMove(its, its.findIndex((i) => i.id === active.id), its.findIndex((i) => i.id === over.id)));
  };

  useEffect(() => {
    const s = job.state;
    if (s.status !== "done" && s.status !== "error") return;
    addHistory({ toolId: manifest.id, at: Date.now(), inputs: files.map((f) => ({ name: f.name, size: f.size })), outputs: s.status === "done" ? s.outputs.map((o) => ({ name: o.name, size: o.data.size })) : [], status: s.status === "done" ? "ok" : "error", ...(s.status === "error" ? { error: s.message } : {}) }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.state]);

  if (job.state.status === "done") {
    return <ResultPanel outputs={job.state.outputs} inputBytes={files.reduce((s, f) => s + f.size, 0)} toolId={manifest.id} onStartOver={() => { setFiles([]); setItems([]); job.reset(); }} />;
  }
  const running = job.state.status === "running";
  return (
    <>
      <DropZone accepts={manifest.accepts} multiple compact={files.length > 0} onFiles={addFiles} onReject={setErrors} />
      {errors.length > 0 && <ul className="notice notice-warn" role="alert">{errors.map((r) => <li key={r.name + r.reason}><strong>{r.name}</strong>: {r.reason}</li>)}</ul>}
      {items.length > 0 && (
        <>
          <div className="grid-toolbar">
            <span className="muted">{items.length} page{items.length === 1 ? "" : "s"} · drag to reorder</span>
            <button type="button" className="btn btn-plain" onClick={() => setItems((its) => its.map((i) => ({ ...i, rotate: (i.rotate + 90) % 360 })))}><Icon name="rotate" size={14} /> Rotate all</button>
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={items.map((i) => i.id)} strategy={rectSortingStrategy}>
              <ul className="page-grid" aria-label="Pages">
                {items.map((it, i) => (
                  <Tile key={it.id} item={it} index={i} count={items.length} fileName={files[it.file]?.name ?? ""}
                    onRotate={(d) => setItems((its) => its.map((x) => (x.id === it.id ? { ...x, rotate: (x.rotate + d) % 360 } : x)))}
                    onDelete={() => setItems((its) => its.filter((x) => x.id !== it.id))}
                    onMove={(to) => move(i, to)} />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </>
      )}
      {job.state.status === "error" && <p className="notice notice-error" role="alert"><Icon name="alert" size={16} /> {job.state.message}</p>}
      {files.length > 0 && (
        <div className="action-bar">
          {running ? <span className="muted">Saving…</span> : (
            <button type="button" className="btn btn-primary btn-lg" disabled={items.length === 0}
              onClick={() => { touchRecent(manifest.id).catch(() => {}); job.start(files, { pages: items.map(({ file, page, rotate }) => ({ file, page, rotate })) }); }}>
              Save PDF ({items.length} page{items.length === 1 ? "" : "s"})
            </button>
          )}
        </div>
      )}
    </>
  );
}
