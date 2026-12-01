"use client";
import type { ToolUI } from "@/core/registry/types";
import { Field } from "@/ui/form";
import { DEFAULTS, type UnlockOptions } from "./process";

function Options({ value, onChange }: { value: UnlockOptions; onChange(o: UnlockOptions): void }) {
  return (
    <div className="form">
      <Field label="Password" hint="Leave empty if the PDF opens without a password but is restricted (e.g. no printing).">
        <input className="text-input wf-name" type="password" aria-label="Password" autoComplete="off" value={value.password} onChange={(e) => onChange({ password: e.target.value })} />
      </Field>
      <p className="field-hint">Only for PDFs you&apos;re allowed to open. UtilityOS can&apos;t remove a password you don&apos;t know.</p>
    </div>
  );
}
export const ui: ToolUI<UnlockOptions> = { defaults: DEFAULTS, Options };
