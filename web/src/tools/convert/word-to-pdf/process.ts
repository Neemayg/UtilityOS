import { ToolError, type ToolProcessor } from "@/core/registry/types";
// Word → PDF needs the DOM (rendering + print), so it runs on its custom page, not in the worker.
export const processor: ToolProcessor<Record<string, never>> = {
  async run() { throw new ToolError("Word to PDF runs on its own page."); },
};
