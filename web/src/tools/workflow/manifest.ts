import type { ToolManifest } from "@/core/registry/types";
/** Internal tool that executes a workflow in the job worker. Not listed anywhere. */
export const runWorkflow: ToolManifest = {
  id: "workflow.run", slug: "run-workflow", name: "Workflow", description: "Runs a saved workflow.",
  category: "workflow", icon: "workflow", keywords: [], accepts: ["*/*"], multiple: true, minFiles: 1,
  workflowStep: false, hidden: true,
  actionLabel: () => "Run workflow",
  loadUI: async () => ({ defaults: { steps: [] }, Options: null }),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
