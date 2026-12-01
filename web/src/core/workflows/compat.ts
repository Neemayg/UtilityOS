import { mimeMatches } from "@/core/registry/registry";
import type { ToolManifest } from "@/core/registry/types";

/** Can `next` take what `prev` produces? ("image/*" output matches "image/*" input.) */
export function canFollow(prev: ToolManifest, next: ToolManifest): boolean {
  const out = prev.produces;
  if (!out || !next.workflowStep) return false;
  return next.accepts.some((a) => mimeMatches(out, a) || (out.endsWith("/*") && a === out));
}

export function stepProblem(steps: (ToolManifest | undefined)[]): string | null {
  if (steps.length === 0) return "Add at least one step.";
  for (const [i, t] of steps.entries()) {
    if (!t) return `Step ${i + 1} uses a tool that no longer exists.`;
    if (!t.workflowStep) return `${t.name} can't be used in a workflow.`;
    if (i > 0 && !canFollow(steps[i - 1]!, t)) return `${t.name} can't take the output of ${steps[i - 1]!.name}.`;
  }
  return null;
}
