"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field, Segmented } from "@/ui/form";
import { DEFAULTS, type OcrOptions } from "./options";

function Options({ value, onChange }: { value: OcrOptions; onChange(o: OcrOptions): void }) {
  const set = (p: Partial<OcrOptions>) => onChange({ ...value, ...p });
  return (
    <div className="form">
      <Field label="Save as" hint={value.output === "pdf" ? "Looks the same, but you can search, select and copy the text." : "Just the words, as a .txt file."}>
        <Segmented<OcrOptions["output"]> label="Save as" value={value.output} onChange={(output) => set({ output })}
          options={[{ value: "pdf", label: "Searchable PDF" }, { value: "text", label: "Text file" }]} />
      </Field>
      <Field label="Skip pages that already have text" hint="Saves time on PDFs that are only partly scanned.">
        <input type="checkbox" aria-label="Skip pages that already have text" checked={value.skipText} onChange={(e) => set({ skipText: e.target.checked })} />
      </Field>
      <p className="field-hint">English only for now. Recognition runs on this device — about 2–5 seconds per page. The first run downloads the 4 MB language model once.</p>
    </div>
  );
}
export const ui: ToolUI<OcrOptions> = { defaults: DEFAULTS, Options };
