export type SplitMode = "each" | "every" | "ranges";
export interface SplitOptions { mode: SplitMode; every: number; ranges: string }
export const DEFAULTS: SplitOptions = { mode: "each", every: 2, ranges: "" };
