"use client";
import "@/tools";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PRESETS } from "@/core/workflows/presets";
import { listSavedWorkflows, deleteWorkflow } from "@/core/workflows/store";
import type { Workflow } from "@/core/workflows/types";
import { StepChips } from "./StepChips";

function Card({ w, onDelete }: { w: Workflow; onDelete?(): void }) {
  return (
    <li className="wf-card" data-testid="workflow-card">
      <div className="wf-card-main">
        <h3>{w.name}</h3>
        {w.description && <p className="muted">{w.description}</p>}
        <StepChips steps={w.steps} />
      </div>
      <div className="row-actions">
        {onDelete && <button type="button" className="btn btn-plain" onClick={onDelete}>Delete</button>}
        <Link className="btn btn-primary" href={`/workflows/run/?id=${encodeURIComponent(w.id)}`}>Use</Link>
      </div>
    </li>
  );
}

export function WorkflowsView() {
  const [saved, setSaved] = useState<Workflow[]>([]);
  const load = () => listSavedWorkflows().then(setSaved).catch(() => {});
  useEffect(() => { load(); }, []);
  return (
    <main className="page">
      <div className="page-head">
        <h1>Workflows</h1>
        <Link className="btn btn-primary" href="/workflows/new/">New workflow</Link>
      </div>
      <p className="muted">Chain tools together: each step&apos;s result goes straight into the next. Everything still runs on your device.</p>
      {saved.length > 0 && (
        <section>
          <h2 className="group-title">Your workflows</h2>
          <ul className="wf-list">{saved.map((w) => <Card key={w.id} w={w} onDelete={() => deleteWorkflow(w.id).then(load)} />)}</ul>
        </section>
      )}
      <section>
        <h2 className="group-title">Ready-made</h2>
        <ul className="wf-list">{PRESETS.map((w) => <Card key={w.id} w={w} />)}</ul>
      </section>
    </main>
  );
}
