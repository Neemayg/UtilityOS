import type { Level } from "../_shared/engine";
export interface CompressVideoOptions { level: Level; maxHeight: 0 | 1080 | 720 | 480 }
export const DEFAULTS: CompressVideoOptions = { level: "medium", maxHeight: 1080 };
