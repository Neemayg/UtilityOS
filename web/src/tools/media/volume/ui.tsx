"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type VolumeOptions } from "./process";

function Options({ value, onChange }: { value: VolumeOptions; onChange(o: VolumeOptions): void }) {
  const set = (p: Partial<VolumeOptions>) => onChange({ ...value, ...p });
  return (
    <div className="form">
      <Field label="Mode" hint={value.mode === "normalize" ? "Makes it as loud as possible without distortion." : "Raise or lower by a fixed amount. Loud parts may clip."}>
        <Segmented label="Mode" value={value.mode} onChange={(mode) => set({ mode })} options={[{ value: "normalize", label: "Normalize" }, { value: "change", label: "Change by…" }]} />
      </Field>
      {value.mode === "change" && (
        <Field label="Change" hint={`${value.db > 0 ? "+" : ""}${value.db} dB (${value.db > 0 ? "louder" : value.db < 0 ? "quieter" : "no change"}; +6 dB ≈ twice as loud)`}>
          <input type="range" min={-20} max={20} step={1} aria-label="Change in decibels" value={value.db} onChange={(e) => set({ db: Number(e.target.value) })} />
        </Field>
      )}
      <p className="field-hint">Works on audio files and on the sound of videos. The format stays the same.</p>
    </div>
  );
}
export const ui: ToolUI<VolumeOptions> = { defaults: DEFAULTS, Options };
