"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type ConvertOptions } from "./process";

const HINT: Record<ConvertOptions["to"], string> = {
  jpeg: "Best for photos. Smallest for complex images; no transparency.",
  png: "Lossless and supports transparency. Best for screenshots and graphics.",
  webp: "Modern format: small files, transparency, works in all current browsers.",
};

function Options({ value, onChange }: { value: ConvertOptions; onChange(o: ConvertOptions): void }) {
  return (
    <div className="form">
      <Field label="Convert to" hint={HINT[value.to]}>
        <Segmented label="Convert to" value={value.to} onChange={(to) => onChange({ to })}
          options={[{ value: "jpeg", label: "JPG" }, { value: "png", label: "PNG" }, { value: "webp", label: "WebP" }]} />
      </Field>
    </div>
  );
}
export const ui: ToolUI<ConvertOptions> = { defaults: DEFAULTS, Options };
