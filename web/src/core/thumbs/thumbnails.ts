import * as Comlink from "comlink";
import type { WorkerApi } from "@/core/jobs/worker";
import { spawnJobWorker } from "@/core/jobs/workerExecutor";

/** A dedicated instance of the job worker used only for thumbnails; dispose() terminates it. */
export function createThumbnailer() {
  const worker = spawnJobWorker("utilityos-thumbs");
  const api = Comlink.wrap<WorkerApi>(worker);
  return {
    render: (file: File, size: number, onCount: (n: number) => void, onThumb: (page: number, blob: Blob) => void) =>
      api.thumbnails(file, size, Comlink.proxy(onCount), Comlink.proxy(onThumb)),
    dispose: () => worker.terminate(),
  };
}
