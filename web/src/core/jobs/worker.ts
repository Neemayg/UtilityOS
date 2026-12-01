/// <reference lib="webworker" />
import * as Comlink from "comlink";
import "@/tools"; // registers every tool manifest
import { toolById } from "@/core/registry/registry";
import { ToolError } from "@/core/registry/types";
import { GENERIC_ERROR, type ProgressFn, type WorkerResult } from "./job";
import { renderThumbnails } from "@/core/thumbs/render";

const api = {
  async run(toolId: string, files: File[], options: unknown, onProgress: ProgressFn): Promise<WorkerResult> {
    const manifest = toolById(toolId);
    if (!manifest) return { ok: false, message: `Unknown tool: ${toolId}` };
    try {
      const processor = await manifest.loadProcessor();
      const outputs = await processor.run(files, options, {
        progress: (f, label) => void onProgress(f, label),
        signal: new AbortController().signal, // cancellation terminates the whole worker
      });
      return { ok: true, outputs };
    } catch (e) {
      if (e instanceof ToolError) return { ok: false, message: e.message, file: e.file };
      console.error("[UtilityOS worker]", e);
      return { ok: false, message: GENERIC_ERROR };
    }
  },

  /** Page thumbnails for page-grid tools (same worker, so there is one worker entry point). */
  thumbnails: renderThumbnails,
};

export type WorkerApi = typeof api;
Comlink.expose(api);
