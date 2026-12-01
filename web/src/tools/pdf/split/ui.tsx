"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type SplitOptions, type SplitMode } from "./options";

function Options({ value, onChange }: { value: SplitOptions; onChange(o: SplitOptions): void }) {
  return (
    <div className="form">
      <Field label="Split into">
        <Segmented<SplitMode> label="Split into" value={value.mode} onChange={(mode) => onChange({ ...value, mode })}
          options={[{ value: "each", label: "Every page" }, { value: "every", label: "Every N pages" }, { value: "ranges", label: "Custom ranges" }]} />
      </Field>
      {value.mode === "every" && (
        <Field label="Pages per part">
          <input className="text-input num-input" type="number" min={1} aria-label="Pages per part" value={value.every} onChange={(e) => onChange({ ...value, every: Number(e.target.value) })} />
        </Field>
      )}
      {value.mode === "ranges" && (
        <Field label="Ranges" hint="Each range becomes its own PDF, e.g. 1-3, 4-6, 7-">
          <input className="text-input" aria-label="Ranges" placeholder="1-3, 4-6, 7-" value={value.ranges} onChange={(e) => onChange({ ...value, ranges: e.target.value })} />
        </Field>
      )}
    </div>
  );
}
export const ui: ToolUI<SplitOptions> = { defaults: DEFAULTS, Options };
