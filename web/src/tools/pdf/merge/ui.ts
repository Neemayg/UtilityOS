import type { ToolUI } from "@/core/registry/types";

// Merge has no options beyond file order (set in the file list).
export const ui: ToolUI<Record<string, never>> = { defaults: {}, Options: null };
