export interface WatermarkOptions { text: string; layout: "center" | "tiled"; opacity: number; size: number; color: "gray" | "red" | "blue" | "black"; angle: 0 | 45 }
export const DEFAULTS: WatermarkOptions = { text: "CONFIDENTIAL", layout: "center", opacity: 0.2, size: 60, color: "gray", angle: 45 };
