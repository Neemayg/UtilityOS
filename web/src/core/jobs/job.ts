import type { OutputFile } from "../registry/types";

export type JobState =
  | { status: "idle" }
  | { status: "running"; progress: number; label?: string }
  | { status: "done"; outputs: OutputFile[] }
  | { status: "error"; message: string; file?: string }
  | { status: "cancelled" };

export type WorkerResult =
  | { ok: true; outputs: OutputFile[] }
  | { ok: false; message: string; file?: string };

export type ProgressFn = (fraction: number, label?: string) => void;

/** Runs a tool somewhere (a Web Worker in the app, in-thread in tests). */
export interface Executor {
  run(toolId: string, files: File[], options: unknown, onProgress: ProgressFn): Promise<WorkerResult>;
  /** Stop the current run immediately; its promise may never settle. */
  cancel(): void;
}

export const GENERIC_ERROR = "Something went wrong while processing. Please try again.";

export interface JobController {
  start(toolId: string, files: File[], options: unknown): Promise<void>;
  cancel(): void;
}

/** State machine around an Executor. Results from a cancelled or superseded run are ignored. */
export function createJob(executor: Executor, onState: (s: JobState) => void): JobController {
  let runId = 0;
  let running = false;
  return {
    async start(toolId, files, options) {
      const id = ++runId;
      running = true;
      let settled = false; // progress messages travel on a separate channel and can arrive after the result
      onState({ status: "running", progress: 0 });
      try {
        const result = await executor.run(toolId, files, options, (progress, label) => {
          if (id === runId && !settled) onState({ status: "running", progress: Math.min(1, Math.max(0, progress)), label });
        });
        settled = true;
        if (id !== runId) return;
        onState(result.ok ? { status: "done", outputs: result.outputs } : { status: "error", message: result.message, file: result.file });
      } catch {
        settled = true;
        if (id === runId) onState({ status: "error", message: GENERIC_ERROR });
      } finally {
        if (id === runId) running = false;
      }
    },
    cancel() {
      if (!running) return;
      runId++;
      running = false;
      executor.cancel();
      onState({ status: "cancelled" });
    },
  };
}
