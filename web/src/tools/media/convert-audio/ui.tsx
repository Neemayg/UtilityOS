"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type AudioOutOptions } from "./process";

function Options({ value, onChange }: { value: AudioOutOptions; onChange(o: AudioOutOptions): void }) {
  const set = (p: Partial<AudioOutOptions>) => onChange({ ...value, ...p });
  return (
    <div className="form">
      <Field label="Format" hint={{ m4a: "AAC — plays everywhere (iPhone, Android, WhatsApp, Windows); small and good quality.", wav: "Uncompressed — large, perfect quality.", ogg: "Opus — smallest at the same quality." }[value.to]}>
        <Segmented label="Format" value={value.to} onChange={(to) => set({ to })} options={[{ value: "m4a", label: "M4A" }, { value: "wav", label: "WAV" }, { value: "ogg", label: "OGG" }]} />
      </Field>
      {value.to !== "wav" && <Field label="Quality"><Segmented label="Quality" value={value.quality} onChange={(quality) => set({ quality })} options={[{ value: "high", label: "High" }, { value: "medium", label: "Medium" }, { value: "low", label: "Small file" }]} /></Field>}
    </div>
  );
}
export const ui: ToolUI<AudioOutOptions> = { defaults: DEFAULTS, Options };
