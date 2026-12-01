"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type RotateOptions } from "./process";

function Options({ value, onChange }: { value: RotateOptions; onChange(o: RotateOptions): void }) {
  return (
    <div className="form">
      <Field label="Rotate">
        <Segmented label="Rotate" value={String(value.angle) as "90" | "180" | "270"} onChange={(a) => onChange({ ...value, angle: Number(a) as RotateOptions["angle"] })}
          options={[{ value: "90", label: "90° right" }, { value: "180", label: "180°" }, { value: "270", label: "90° left" }]} />
      </Field>
      <Field label="Pages" hint="Leave empty to rotate every page.">
        <input className="text-input" aria-label="Pages" placeholder="All pages" value={value.pages} onChange={(e) => onChange({ ...value, pages: e.target.value })} />
      </Field>
    </div>
  );
}
export const ui: ToolUI<RotateOptions> = { defaults: DEFAULTS, Options };
