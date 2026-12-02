import type { Level } from "@/core/compress/targets";
/** maxHeight 0 = automatic: lowered only when the size target leaves too few bits for a sharp picture. */
export interface CompressVideoOptions { level: Level; maxHeight: 0 | 1080 | 720 | 480 }
export const DEFAULTS: CompressVideoOptions = { level: "balanced", maxHeight: 0 };
