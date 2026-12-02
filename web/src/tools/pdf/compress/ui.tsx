"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type CompressPdfOptions, type PdfLevel } from "./options";
import { LEVEL_OPTIONS, levelHint } from "@/core/compress/targets";

function Options({ value, onChange }: { value: CompressPdfOptions; onChange(o: CompressPdfOptions): void }) {
  return (
    <div className="form">
      <Field label="Compression" hint={levelHint(value.level)}>
        <Segmented<PdfLevel> label="Compression" value={value.level} onChange={(level) => onChange({ ...value, level })}
          options={LEVEL_OPTIONS} />
      </Field>
      <Field label="Reach the size even if pages become pictures" hint="Only used when a text-heavy PDF can't get small enough otherwise. Text stops being selectable.">
        <input type="checkbox" aria-label="Reach the size even if pages become pictures" checked={!!value.flatten} onChange={(e) => onChange({ ...value, flatten: e.target.checked })} />
      </Field>
      <p className="field-hint">Text stays sharp and selectable. Images are shrunk just enough to reach the size.</p>
    </div>
  );
}
export const ui: ToolUI<CompressPdfOptions> = { defaults: DEFAULTS, Options };
