export interface WorkflowStep { toolId: string; options: unknown }
export interface Workflow { id: string; name: string; description?: string; steps: WorkflowStep[]; preset?: boolean }
export interface RunWorkflowOptions { steps: WorkflowStep[] }
