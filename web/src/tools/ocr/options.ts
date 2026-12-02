export interface OcrOptions { output: "pdf" | "text"; skipText: boolean }
export const DEFAULTS: OcrOptions = { output: "pdf", skipText: true };
