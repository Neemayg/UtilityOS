"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type ToImagesOptions } from "./options";

function Options({ value, onChange }: { value: ToImagesOptions; onChange(o: ToImagesOptions): void }) {
  return (
    <div className="form">
      <Field label="Format" hint="JPG is smaller; PNG is sharper for text and diagrams.">
        <Segmented label="Format" value={value.format} onChange={(format) => onChange({ ...value, format })}
          options={[{ value: "jpeg", label: "JPG" }, { value: "png", label: "PNG" }]} />
      </Field>
      <Field label="Resolution">
        <Segmented label="Resolution" value={String(value.dpi) as "72" | "150" | "300"} onChange={(d) => onChange({ ...value, dpi: Number(d) as ToImagesOptions["dpi"] })}
          options={[{ value: "72", label: "Screen" }, { value: "150", label: "Standard" }, { value: "300", label: "Print" }]} />
      </Field>
      <Field label="Pages" hint="Leave empty for all pages, or e.g. 1-3, 5.">
        <input className="text-input" aria-label="Pages" placeholder="All pages" value={value.pages} onChange={(e) => onChange({ ...value, pages: e.target.value })} />
      </Field>
    </div>
  );
}
export const ui: ToolUI<ToImagesOptions> = { defaults: DEFAULTS, Options };
