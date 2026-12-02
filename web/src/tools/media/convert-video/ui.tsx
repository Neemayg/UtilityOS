"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type ConvertVideoOptions } from "./process";

function Options({ value, onChange }: { value: ConvertVideoOptions; onChange(o: ConvertVideoOptions): void }) {
  const set = (p: Partial<ConvertVideoOptions>) => onChange({ ...value, ...p });
  return (
    <div className="form">
      <Field label="Convert to" hint={{ mp4: "Plays everywhere.", webm: "Smaller; great for the web.", mov: "For Apple apps like iMovie and Final Cut." }[value.to]}>
        <Segmented label="Convert to" value={value.to} onChange={(to) => set({ to })} options={[{ value: "mp4", label: "MP4" }, { value: "webm", label: "WebM" }, { value: "mov", label: "MOV" }]} />
      </Field>
      <Field label="Quality"><Segmented label="Quality" value={value.quality} onChange={(quality) => set({ quality })} options={[{ value: "high", label: "High" }, { value: "medium", label: "Medium" }, { value: "low", label: "Small file" }]} /></Field>
    </div>
  );
}
export const ui: ToolUI<ConvertVideoOptions> = { defaults: DEFAULTS, Options };
