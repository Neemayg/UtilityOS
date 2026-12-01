"use client";
import { useState } from "react";
import type { ToolUI } from "@/core/registry/types";
import { Field } from "@/ui/form";
import { DEFAULTS, validate, type ProtectOptions } from "./process";

function Options({ value, onChange }: { value: ProtectOptions; onChange(o: ProtectOptions): void }) {
  const [show, setShow] = useState(false);
  const set = (p: Partial<ProtectOptions>) => onChange({ ...value, ...p });
  const problem = value.password || value.confirm ? validate(value) : null;
  return (
    <div className="form">
      <Field label="Password"><input className="text-input wf-name" type={show ? "text" : "password"} aria-label="Password" autoComplete="new-password" value={value.password} onChange={(e) => set({ password: e.target.value })} /></Field>
      <Field label="Repeat password"><input className="text-input wf-name" type={show ? "text" : "password"} aria-label="Repeat password" autoComplete="new-password" value={value.confirm} onChange={(e) => set({ confirm: e.target.value })} /></Field>
      <Field label="Show password"><input type="checkbox" aria-label="Show password" checked={show} onChange={(e) => setShow(e.target.checked)} /></Field>
      <Field label="Allow printing"><input type="checkbox" aria-label="Allow printing" checked={value.allowPrinting} onChange={(e) => set({ allowPrinting: e.target.checked })} /></Field>
      <Field label="Allow copying text"><input type="checkbox" aria-label="Allow copying text" checked={value.allowCopying} onChange={(e) => set({ allowCopying: e.target.checked })} /></Field>
      {problem && <p className="field-hint" role="status">{problem}</p>}
      <p className="field-hint">The password never leaves this page and isn&apos;t saved anywhere.</p>
    </div>
  );
}
export const ui: ToolUI<ProtectOptions> = { defaults: DEFAULTS, Options };
