"use client";
import { useEffect, useRef, useState } from "react";
import { Segmented } from "@/ui/form";

export interface Signature { png: Uint8Array; url: string; aspect: number /* width / height */ }

const SCRIPT_FONTS = `"Snell Roundhand", "Apple Chancery", "Brush Script MT", "Segoe Script", cursive`;
const INK = { black: "#1a1a1f", blue: "#1a3fa8" } as const;

/** Draw or type a signature. Produces a transparent PNG trimmed to the ink. */
export function SignaturePad({ onDone, onCancel }: { onDone(s: Signature): void; onCancel(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [ink, setInk] = useState<keyof typeof INK>("black");
  const [name, setName] = useState("");
  const [hasInk, setHasInk] = useState(false);
  const last = useRef<[number, number] | null>(null);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { clear(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [mode]);
  useEffect(() => {
    if (mode !== "type") return;
    const c = canvas.current!, ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    if (!name.trim()) { setHasInk(false); return; }
    let size = 110;
    ctx.font = `${size}px ${SCRIPT_FONTS}`;
    while (ctx.measureText(name).width > c.width - 60 && size > 30) { size -= 6; ctx.font = `${size}px ${SCRIPT_FONTS}`; }
    ctx.fillStyle = INK[ink];
    ctx.textBaseline = "middle";
    ctx.fillText(name, 30, c.height / 2);
    setHasInk(true);
  }, [mode, name, ink]);

  function clear() {
    const c = canvas.current; if (!c) return;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setHasInk(false);
  }
  function point(e: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * e.currentTarget.width, ((e.clientY - r.top) / r.height) * e.currentTarget.height];
  }
  function stroke(to: [number, number]) {
    const ctx = canvas.current!.getContext("2d")!;
    ctx.strokeStyle = INK[ink]; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(...(last.current ?? to)); ctx.lineTo(...to); ctx.stroke();
    last.current = to;
    setHasInk(true);
  }

  async function done() {
    const src = canvas.current!;
    const { data, width, height } = src.getContext("2d")!.getImageData(0, 0, src.width, src.height);
    let x0 = width, y0 = height, x1 = -1, y1 = -1;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3]! > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return;
    const pad = 6;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(width - 1, x1 + pad); y1 = Math.min(height - 1, y1 + pad);
    const out = document.createElement("canvas");
    out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext("2d")!.drawImage(src, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    const blob = await new Promise<Blob>((res) => out.toBlob((b) => res(b!), "image/png"));
    onDone({ png: new Uint8Array(await blob.arrayBuffer()), url: URL.createObjectURL(blob), aspect: out.width / out.height });
  }

  return (
    <dialog ref={dialog} className="sig-dialog" aria-label="Create signature" onCancel={(e) => { e.preventDefault(); onCancel(); }}>
      <div className="sig-head">
        <h2>Your signature</h2>
        <Segmented<"draw" | "type"> label="Signature method" value={mode} onChange={setMode} options={[{ value: "draw", label: "Draw" }, { value: "type", label: "Type" }]} />
      </div>
      {mode === "type" && <input className="text-input sig-name" aria-label="Type your name" placeholder="Type your name" value={name} autoFocus onChange={(e) => setName(e.target.value)} />}
      <canvas ref={canvas} width={900} height={300} className={`sig-canvas${mode === "draw" ? " is-drawable" : ""}`} aria-label={mode === "draw" ? "Signature drawing area" : "Signature preview"}
        onPointerDown={(e) => { if (mode !== "draw") return; e.currentTarget.setPointerCapture(e.pointerId); last.current = null; stroke(point(e)); }}
        onPointerMove={(e) => { if (mode === "draw" && e.buttons & 1) stroke(point(e)); }}
        onPointerUp={() => { last.current = null; }} />
      <div className="sig-foot">
        <Segmented<keyof typeof INK> label="Ink" value={ink} onChange={setInk} options={[{ value: "black", label: "Black" }, { value: "blue", label: "Blue" }]} />
        <span className="spacer" />
        {mode === "draw" && <button type="button" className="btn btn-plain" onClick={clear}>Clear</button>}
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn-primary" disabled={!hasInk} onClick={done}>Use signature</button>
      </div>
      <p className="field-hint">Your signature stays on this device. It isn&apos;t saved after you leave the page.</p>
    </dialog>
  );
}
