"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type ImagesToPdfOptions } from "./layout";

function Options({ value, onChange }: { value: ImagesToPdfOptions; onChange(o: ImagesToPdfOptions): void }) {
  return (
    <div className="form">
      <Field label="Page size" hint="“Fit” makes each page the size of its image.">
        <Segmented label="Page size" value={value.pageSize} onChange={(pageSize) => onChange({ ...value, pageSize })}
          options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }, { value: "fit", label: "Fit" }]} />
      </Field>
      {value.pageSize !== "fit" && (
        <Field label="Orientation">
          <Segmented label="Orientation" value={value.orientation} onChange={(orientation) => onChange({ ...value, orientation })}
            options={[{ value: "auto", label: "Auto" }, { value: "portrait", label: "Portrait" }, { value: "landscape", label: "Landscape" }]} />
        </Field>
      )}
      <Field label="Margin">
        <Segmented label="Margin" value={value.margin} onChange={(margin) => onChange({ ...value, margin })}
          options={[{ value: "none", label: "None" }, { value: "small", label: "Small" }, { value: "large", label: "Large" }]} />
      </Field>
    </div>
  );
}

export const ui: ToolUI<ImagesToPdfOptions> = { defaults: DEFAULTS, Options };
