"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type ResizeOptions, type ResizeMode } from "./size";

function Options({ value, onChange }: { value: ResizeOptions; onChange(o: ResizeOptions): void }) {
  const set = (p: Partial<ResizeOptions>) => onChange({ ...value, ...p });
  return (
    <div className="form">
      <Field label="Resize by">
        <Segmented<ResizeMode> label="Resize by" value={value.mode} onChange={(mode) => set({ mode })}
          options={[{ value: "percent", label: "Percentage" }, { value: "size", label: "Size in pixels" }]} />
      </Field>
      {value.mode === "percent" ? (
        <Field label="Percentage" hint="50% halves the width and height.">
          <input className="text-input num-input" type="number" min={1} max={1000} aria-label="Percentage" value={value.percent} onChange={(e) => set({ percent: Number(e.target.value) })} />
        </Field>
      ) : (
        <>
          <Field label="Width" hint="px — leave 0 to set by height">
            <input className="text-input num-input" type="number" min={0} aria-label="Width" value={value.width} onChange={(e) => set({ width: Number(e.target.value) })} />
          </Field>
          <Field label="Height" hint="px — leave 0 to set by width">
            <input className="text-input num-input" type="number" min={0} aria-label="Height" value={value.height} onChange={(e) => set({ height: Number(e.target.value) })} />
          </Field>
          <Field label="Keep proportions" hint={value.keepAspect ? "Fits inside the size without stretching." : "Stretches to exactly this size."}>
            <input type="checkbox" aria-label="Keep proportions" checked={value.keepAspect} onChange={(e) => set({ keepAspect: e.target.checked })} />
          </Field>
        </>
      )}
    </div>
  );
}
export const ui: ToolUI<ResizeOptions> = { defaults: DEFAULTS, Options };
