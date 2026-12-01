"use client";
import { useRef, useState, type DragEvent } from "react";
import { filterFiles, acceptsLabel, type Rejection } from "./fileTypes";
import { Icon } from "./icons";

interface Props {
  accepts: string[];
  multiple: boolean;
  onFiles(files: File[]): void;
  onReject(rejected: Rejection[]): void;
  compact?: boolean;
}

export function DropZone({ accepts, multiple, onFiles, onReject, compact }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  function take(list: FileList | File[] | null) {
    const files = list ? Array.from(list) : [];
    if (files.length === 0) return;
    const { accepted, rejected } = filterFiles(files, accepts, multiple);
    if (accepted.length) onFiles(accepted);
    if (rejected.length) onReject(rejected);
  }

  const label = acceptsLabel(accepts);
  return (
    <div
      data-testid="dropzone"
      className={`dropzone${over ? " is-over" : ""}${compact ? " is-compact" : ""}`}
      onDragOver={(e: DragEvent) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e: DragEvent) => { e.preventDefault(); e.stopPropagation(); setOver(false); take(e.dataTransfer.files); }}
    >
      <input
        ref={input}
        type="file"
        hidden
        multiple={multiple}
        accept={accepts.join(",")}
        aria-label={`Choose ${label} files`}
        onChange={(e) => { take(e.target.files); e.target.value = ""; }}
      />
      {compact ? (
        <button type="button" className="btn btn-plain" onClick={() => input.current?.click()}>
          <Icon name="upload" size={16} /> Add more files
        </button>
      ) : (
        <>
          <div className="dropzone-icon"><Icon name="upload" size={28} /></div>
          <p className="dropzone-title">Drop {label} {multiple ? "files" : "file"} here</p>
          <p className="dropzone-sub">or</p>
          <button type="button" className="btn btn-primary" onClick={() => input.current?.click()}>
            Choose {multiple ? "files" : "file"}
          </button>
          <p className="dropzone-hint">You can also paste with ⌘V</p>
        </>
      )}
    </div>
  );
}
