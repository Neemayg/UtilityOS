"use client";
import "@/tools";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { allTools, toolById } from "@/core/registry/registry";
import type { ToolUI } from "@/core/registry/types";
import { canFollow, stepProblem } from "@/core/workflows/compat";
import { saveWorkflow } from "@/core/workflows/store";
import { Icon } from "../icons";

interface Step { key: number; toolId: string; options: unknown; ui?: ToolUI<any> }
let seq = 0;

export function WorkflowBuilder() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [error, setError] = useState("");
  const last = steps.length ? toolById(steps[steps.length - 1]!.toolId) : undefined;
  const choices = allTools().filter((t) => t.workflowStep && (!last || canFollow(last, t)));

  async function addStep(toolId: string) {
    const ui = await toolById(toolId)!.loadUI();
    setSteps((s) => [...s, { key: seq++, toolId, options: structuredClone(ui.defaults), ui }]);
    setError("");
  }
  useEffect(() => { setError(""); }, [name]);

  async function save() {
    const problem = !name.trim() ? "Give the workflow a name." : stepProblem(steps.map((s) => toolById(s.toolId)));
    if (problem) { setError(problem); return; }
    await saveWorkflow(name, steps.map(({ toolId, options }) => ({ toolId, options })));
    router.push("/workflows/");
  }

  return (
    <main className="page">
      <h1>New workflow</h1>
      <div className="group">
        <div className="group-row">
          <label htmlFor="wf-name" className="field-label">Name</label>
          <input id="wf-name" className="text-input wf-name" placeholder="e.g. Scan to small PDF" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
      </div>
      <ol className="wf-steps" aria-label="Workflow steps">
        {steps.map((s, i) => {
          const t = toolById(s.toolId)!;
          const Options = s.ui?.Options;
          return (
            <li key={s.key} className="wf-step" data-testid="workflow-step">
              <div className="wf-step-head">
                <span className="wf-step-num">{i + 1}</span>
                <span className={`tile-icon cat-${t.category}`}><Icon name={t.icon} size={16} /></span>
                <strong>{t.name}</strong>
                <button type="button" className="icon-btn wf-remove" aria-label={`Remove step ${i + 1}`} onClick={() => setSteps((x) => x.slice(0, i))}><Icon name="x" size={16} /></button>
              </div>
              {Options && <div className="options"><Options value={s.options} files={[]} onChange={(o: unknown) => setSteps((x) => x.map((y) => (y.key === s.key ? { ...y, options: o } : y)))} /></div>}
            </li>
          );
        })}
      </ol>
      {choices.length > 0 ? (
        <div className="group">
          <div className="group-row">
            <span className="field-label">{steps.length ? "Then…" : "First step"}</span>
            <select className="select" aria-label="Add a step" value="" onChange={(e) => e.target.value && addStep(e.target.value)}>
              <option value="">Add a step…</option>
              {choices.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
        </div>
      ) : (
        <p className="muted">No tool can take the result of {last?.name}. This is the last step.</p>
      )}
      <p className="field-hint">Removing a step also removes the steps after it, so the chain always fits together.</p>
      {error && <p className="notice notice-error" role="alert"><Icon name="alert" size={16} /> {error}</p>}
      <div className="action-bar">
        <button type="button" className="btn btn-plain" onClick={() => router.push("/workflows/")}>Cancel</button>
        <button type="button" className="btn btn-primary btn-lg" onClick={save}>Save workflow</button>
      </div>
    </main>
  );
}
