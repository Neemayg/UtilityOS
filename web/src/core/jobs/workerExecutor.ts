import * as Comlink from "comlink";
import type { Executor } from "./job";
import type { WorkerApi } from "./worker";

/** Executor backed by a dedicated module Web Worker; cancel() terminates it and the next run starts fresh. */
export function createWorkerExecutor(): Executor {
  let worker: Worker | null = null;
  let api: Comlink.Remote<WorkerApi> | null = null;
  return {
    run(toolId, files, options, onProgress) {
      if (!worker) {
        worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "utilityos-jobs" });
        api = Comlink.wrap<WorkerApi>(worker);
      }
      return api!.run(toolId, files, options, Comlink.proxy(onProgress));
    },
    cancel() {
      worker?.terminate();
      worker = null;
      api = null;
    },
  };
}
