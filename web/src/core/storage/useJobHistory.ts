"use client";
import { useEffect } from "react";
import type { JobState } from "@/core/jobs/job";
import { addHistory } from "./history";

/** Records a finished custom-page job in History (names and sizes only). */
export function useJobHistory(toolId: string, state: JobState, inputs: File[]) {
  useEffect(() => {
    if (state.status !== "done" && state.status !== "error") return;
    addHistory({
      toolId, at: Date.now(), inputs: inputs.map((f) => ({ name: f.name, size: f.size })),
      outputs: state.status === "done" ? state.outputs.map((o) => ({ name: o.name, size: o.data.size })) : [],
      status: state.status === "done" ? "ok" : "error", ...(state.status === "error" ? { error: state.message } : {}),
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
}
