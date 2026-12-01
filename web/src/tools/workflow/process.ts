import { toolById } from "@/core/registry/registry";
import { ToolError, type OutputFile, type ToolProcessor } from "@/core/registry/types";
import { stepProblem } from "@/core/workflows/compat";
import type { RunWorkflowOptions } from "@/core/workflows/types";

/** Runs workflow steps in order inside the worker; each step's outputs become the next step's inputs. */
export const processor: ToolProcessor<RunWorkflowOptions> = {
  async run(files, { steps }, ctx) {
    if (files.length === 0) throw new ToolError("Add files to run this workflow.");
    const manifests = steps.map((s) => toolById(s.toolId));
    const problem = stepProblem(manifests);
    if (problem) throw new ToolError(problem);
    let current = files;
    let outputs: OutputFile[] = [];
    for (const [i, step] of steps.entries()) {
      const m = manifests[i]!;
      const proc = await m.loadProcessor();
      const progress = (f: number, label?: string) => ctx.progress((i + f) / steps.length, `Step ${i + 1} of ${steps.length} · ${m.name}${label ? ` — ${label}` : ""}`);
      try {
        if (m.multiple || current.length === 1) outputs = await proc.run(current, step.options, { progress, signal: ctx.signal });
        else {
          outputs = [];
          for (const [k, f] of current.entries()) outputs.push(...(await proc.run([f], step.options, { progress: (x, l) => progress((k + x) / current.length, l), signal: ctx.signal })));
        }
      } catch (e) {
        if (e instanceof ToolError) throw new ToolError(`Step ${i + 1} (${m.name}): ${e.message}`, e.file);
        throw e;
      }
      current = outputs.map((o) => new File([o.data], o.name, { type: o.type }));
    }
    ctx.progress(1);
    return outputs;
  },
};
