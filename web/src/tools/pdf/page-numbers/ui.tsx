"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, label, type PageNumberOptions, type NumberPosition, type NumberFormat } from "./options";

function Options({ value, onChange }: { value: PageNumberOptions; onChange(o: PageNumberOptions): void }) {
  const set = (p: Partial<PageNumberOptions>) => onChange({ ...value, ...p });
  return (
    <div className="form">
      <Field label="Position">
        <select className="select" aria-label="Position" value={value.position} onChange={(e) => set({ position: e.target.value as NumberPosition })}>
          <option value="bottom-center">Bottom centre</option><option value="bottom-right">Bottom right</option><option value="bottom-left">Bottom left</option>
          <option value="top-center">Top centre</option><option value="top-right">Top right</option>
        </select>
      </Field>
      <Field label="Format" hint={`Example: “${label(value.format, 3, 12)}”`}>
        <Segmented<NumberFormat> label="Format" value={value.format} onChange={(format) => set({ format })}
          options={[{ value: "n", label: "1" }, { value: "page-n", label: "Page 1" }, { value: "n-of-total", label: "1 / 12" }, { value: "page-n-of-total", label: "Page 1 of 12" }]} />
      </Field>
      <Field label="Start at"><input className="text-input num-input" type="number" min={0} aria-label="Start at" value={value.start} onChange={(e) => set({ start: Number(e.target.value) })} /></Field>
      <Field label="Size"><input className="text-input num-input" type="number" min={6} max={48} aria-label="Size" value={value.size} onChange={(e) => set({ size: Number(e.target.value) })} /></Field>
      <Field label="Skip the first page" hint="Useful for cover pages."><input type="checkbox" aria-label="Skip the first page" checked={value.skipFirst} onChange={(e) => set({ skipFirst: e.target.checked })} /></Field>
    </div>
  );
}
export const ui: ToolUI<PageNumberOptions> = { defaults: DEFAULTS, Options };
