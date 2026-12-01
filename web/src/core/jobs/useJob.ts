"use client";
import { useEffect, useMemo, useState } from "react";
import { createJob, type JobState } from "./job";
import { createWorkerExecutor } from "./workerExecutor";

export function useJob(toolId: string) {
  const [state, setState] = useState<JobState>({ status: "idle" });
  const job = useMemo(() => createJob(createWorkerExecutor(), setState), []);
  // Leaving the page stops any running job (no partial download is ever offered).
  useEffect(() => () => job.cancel(), [job]);
  // Warn before closing or reloading the tab while a job is running.
  useEffect(() => {
    if (state.status !== "running") return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state.status]);
  return {
    state,
    start: (files: File[], options: unknown) => job.start(toolId, files, options),
    cancel: () => job.cancel(),
    reset: () => setState({ status: "idle" }),
  };
}
