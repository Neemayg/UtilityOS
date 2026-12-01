"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type WatermarkOptions } from "./options";

function Options({ value, onChange }: { value: WatermarkOptions; onChange(o: WatermarkOptions): void }) {
  const set = (p: Partial<WatermarkOptions>) => onChange({ ...value, ...p });
  return (
    <div className="form">
      <Field label="Text"><input className="text-input wf-name" aria-label="Watermark text" value={value.text} maxLength={80} onChange={(e) => set({ text: e.target.value })} /></Field>
      <Field label="Layout"><Segmented label="Layout" value={value.layout} onChange={(layout) => set({ layout })} options={[{ value: "center", label: "Once, centred" }, { value: "tiled", label: "Repeated" }]} /></Field>
      <Field label="Angle"><Segmented label="Angle" value={String(value.angle) as "0" | "45"} onChange={(a) => set({ angle: Number(a) as 0 | 45 })} options={[{ value: "45", label: "Diagonal" }, { value: "0", label: "Straight" }]} /></Field>
      <Field label="Colour"><Segmented label="Colour" value={value.color} onChange={(color) => set({ color })} options={[{ value: "gray", label: "Grey" }, { value: "red", label: "Red" }, { value: "blue", label: "Blue" }, { value: "black", label: "Black" }]} /></Field>
      <Field label="Opacity" hint={`${Math.round(value.opacity * 100)}%`}><input type="range" min={5} max={60} aria-label="Opacity" value={Math.round(value.opacity * 100)} onChange={(e) => set({ opacity: Number(e.target.value) / 100 })} /></Field>
      <Field label="Size"><input className="text-input num-input" type="number" min={12} max={120} aria-label="Size" value={value.size} onChange={(e) => set({ size: Number(e.target.value) })} /></Field>
    </div>
  );
}
export const ui: ToolUI<WatermarkOptions> = { defaults: DEFAULTS, Options };
