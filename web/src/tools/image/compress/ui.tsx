"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type CompressOptions, type Level, type OutFormat } from "./plan";

function Options({ value, onChange }: { value: CompressOptions; onChange(o: CompressOptions): void }) {
  return (
    <div className="form">
      <Field label="Compression" hint="Strong gives the smallest files; Low keeps the most detail.">
        <Segmented<Level> label="Compression" value={value.level} onChange={(level) => onChange({ ...value, level })}
          options={[{ value: "low", label: "Low" }, { value: "balanced", label: "Balanced" }, { value: "strong", label: "Strong" }]} />
      </Field>
      <Field label="Maximum size" hint="Shrinks large photos; smaller images are never enlarged.">
        <select className="select" aria-label="Maximum size" value={value.maxDimension} onChange={(e) => onChange({ ...value, maxDimension: Number(e.target.value) })}>
          <option value={0}>Keep original size</option>
          <option value={3840}>3840 px (4K)</option>
          <option value={2560}>2560 px</option>
          <option value={1920}>1920 px (Full HD)</option>
          <option value={1280}>1280 px</option>
        </select>
      </Field>
      <Field label="Format">
        <Segmented<OutFormat> label="Format" value={value.format} onChange={(format) => onChange({ ...value, format })}
          options={[{ value: "same", label: "Keep" }, { value: "jpeg", label: "JPG" }, { value: "webp", label: "WebP" }]} />
      </Field>
      <p className="field-hint">Photo location and camera details are removed from compressed images.</p>
    </div>
  );
}

export const ui: ToolUI<CompressOptions> = { defaults: DEFAULTS, Options };
