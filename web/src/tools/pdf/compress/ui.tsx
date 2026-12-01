"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type CompressPdfOptions, type PdfLevel } from "./options";

const HINTS: Record<PdfLevel, string> = {
  low: "Best quality, smaller savings. Good for printing.",
  balanced: "Good quality for reading on screen and sharing.",
  strong: "Smallest file. Images may look softer.",
};

function Options({ value, onChange }: { value: CompressPdfOptions; onChange(o: CompressPdfOptions): void }) {
  return (
    <div className="form">
      <Field label="Compression" hint={HINTS[value.level]}>
        <Segmented<PdfLevel> label="Compression" value={value.level} onChange={(level) => onChange({ level })}
          options={[{ value: "low", label: "Low" }, { value: "balanced", label: "Balanced" }, { value: "strong", label: "Strong" }]} />
      </Field>
      <p className="field-hint">Text stays sharp and selectable — only images inside the PDF are shrunk.</p>
    </div>
  );
}
export const ui: ToolUI<CompressPdfOptions> = { defaults: DEFAULTS, Options };
