import { toolById } from "@/core/registry/registry";
import type { WorkflowStep } from "@/core/workflows/types";
import { Icon } from "../icons";

export function StepChips({ steps }: { steps: WorkflowStep[] }) {
  return (
    <ol className="step-chips" aria-label="Steps">
      {steps.map((s, i) => {
        const t = toolById(s.toolId);
        return (
          <li key={i}>
            {i > 0 && <span className="step-arrow" aria-hidden="true">→</span>}
            <span className="step-chip"><span className={`tile-icon tile-icon-sm cat-${t?.category ?? "pdf"}`}><Icon name={t?.icon ?? "file"} size={12} /></span>{t?.name ?? s.toolId}</span>
          </li>
        );
      })}
    </ol>
  );
}
