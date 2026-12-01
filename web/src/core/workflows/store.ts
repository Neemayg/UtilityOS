import { db, type SavedWorkflow } from "@/core/storage/db";
import { PRESETS } from "./presets";
import type { Workflow, WorkflowStep } from "./types";

const toWorkflow = (w: SavedWorkflow): Workflow => ({ id: `saved:${w.id}`, name: w.name, steps: w.steps });

export async function saveWorkflow(name: string, steps: WorkflowStep[]): Promise<string> {
  const id = await db.workflows.add({ name: name.trim(), steps, createdAt: Date.now() });
  return `saved:${id}`;
}
export async function listSavedWorkflows(): Promise<Workflow[]> {
  return (await db.workflows.orderBy("createdAt").reverse().toArray()).map(toWorkflow);
}
export async function deleteWorkflow(id: string): Promise<void> {
  const n = Number(id.replace(/^saved:/, ""));
  if (Number.isFinite(n)) await db.workflows.delete(n);
}
export async function getWorkflow(id: string): Promise<Workflow | undefined> {
  if (id.startsWith("preset:")) return PRESETS.find((p) => p.id === id);
  const n = Number(id.replace(/^saved:/, ""));
  const w = Number.isFinite(n) ? await db.workflows.get(n) : undefined;
  return w ? toWorkflow(w) : undefined;
}
