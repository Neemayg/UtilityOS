"use client";
import { useEffect, useState } from "react";
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Icon } from "./icons";
import { formatBytes, typeOf } from "./fileTypes";

export interface FileItem { id: string; file: File }

interface Props {
  items: FileItem[];
  onChange(items: FileItem[]): void;
  reorderable: boolean;
  errorFile?: string;
  disabled?: boolean;
}

function Thumb({ file }: { file: File }) {
  const [url, setUrl] = useState<string | null>(null);
  const isImage = typeOf(file).startsWith("image/");
  useEffect(() => {
    if (!isImage) return;
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file, isImage]);
  if (url) return <img className="thumb" src={url} alt="" />;
  return <div className="thumb thumb-icon"><Icon name={typeOf(file) === "application/pdf" ? "file-text" : "file"} size={20} /></div>;
}

function Row({ item, index, count, props }: { item: FileItem; index: number; count: number; props: Props }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled: !props.reorderable || props.disabled });
  const move = (to: number) => props.onChange(arrayMove(props.items, index, to));
  const hasError = props.errorFile === item.file.name;
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`file-row${isDragging ? " is-dragging" : ""}${hasError ? " has-error" : ""}`}
      data-testid="file-row"
    >
      {props.reorderable && (
        <span className="grip" {...attributes} {...listeners} aria-label={`Drag to reorder ${item.file.name}`}>
          <Icon name="grip" size={16} />
        </span>
      )}
      <Thumb file={item.file} />
      <div className="file-meta">
        <span className="file-name" title={item.file.name}>{item.file.name}</span>
        <span className="file-size">{formatBytes(item.file.size)}</span>
      </div>
      {props.reorderable && (
        <div className="file-actions">
          <button type="button" className="icon-btn" aria-label={`Move ${item.file.name} up`} disabled={props.disabled || index === 0} onClick={() => move(index - 1)}><Icon name="up" size={16} /></button>
          <button type="button" className="icon-btn" aria-label={`Move ${item.file.name} down`} disabled={props.disabled || index === count - 1} onClick={() => move(index + 1)}><Icon name="down" size={16} /></button>
        </div>
      )}
      <button type="button" className="icon-btn" aria-label={`Remove ${item.file.name}`} disabled={props.disabled} onClick={() => props.onChange(props.items.filter((i) => i.id !== item.id))}>
        <Icon name="x" size={16} />
      </button>
    </li>
  );
}

export function FileList(props: Props) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  if (props.items.length === 0) return null;
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = props.items.findIndex((i) => i.id === active.id);
    const to = props.items.findIndex((i) => i.id === over.id);
    props.onChange(arrayMove(props.items, from, to));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={props.items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul className="file-list" aria-label="Files">
          {props.items.map((item, i) => <Row key={item.id} item={item} index={i} count={props.items.length} props={props} />)}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
