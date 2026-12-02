"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type CompressVideoOptions } from "./options";

function Options({ value, onChange }: { value: CompressVideoOptions; onChange(o: CompressVideoOptions): void }) {
  const set = (p: Partial<CompressVideoOptions>) => onChange({ ...value, ...p });
  return (
    <div className="form">
      <Field label="Compression" hint={{ low: "Best picture, smaller savings.", medium: "Good balance for sharing.", high: "Smallest file; softer picture." }[value.level]}>
        <Segmented label="Compression" value={value.level} onChange={(level) => set({ level })} options={[{ value: "low", label: "Light" }, { value: "medium", label: "Balanced" }, { value: "high", label: "Strong" }]} />
      </Field>
      <Field label="Max resolution" hint="Never enlarges a smaller video.">
        <Segmented label="Max resolution" value={String(value.maxHeight) as "0" | "1080" | "720" | "480"} onChange={(v) => set({ maxHeight: Number(v) as CompressVideoOptions["maxHeight"] })}
          options={[{ value: "0", label: "Original" }, { value: "1080", label: "1080p" }, { value: "720", label: "720p" }, { value: "480", label: "480p" }]} />
      </Field>
      <p className="field-hint">Saved as MP4. Uses your Mac&apos;s video hardware, so it&apos;s fast — but long videos still take a while.</p>
    </div>
  );
}
export const ui: ToolUI<CompressVideoOptions> = { defaults: DEFAULTS, Options };
