"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type ExtractOptions } from "./process";

function Options({ value, onChange }: { value: ExtractOptions; onChange(o: ExtractOptions): void }) {
  return (
    <div className="form">
      <Field label="Pages" hint="e.g. 1-3, 5, 8- (8- means to the end)">
        <input className="text-input" aria-label="Pages" placeholder="1-3, 5" value={value.pages} onChange={(e) => onChange({ ...value, pages: e.target.value })} />
      </Field>
      <Field label="These pages">
        <Segmented label="These pages" value={value.mode} onChange={(mode) => onChange({ ...value, mode })}
          options={[{ value: "keep", label: "Keep" }, { value: "remove", label: "Remove" }]} />
      </Field>
    </div>
  );
}
export const ui: ToolUI<ExtractOptions> = { defaults: DEFAULTS, Options };
