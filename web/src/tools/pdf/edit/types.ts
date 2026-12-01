/** All coordinates are fractions (0–1) of the displayed page: x of its width, y of its height. */
export type EditColor = "black" | "blue" | "red" | "yellow" | "green" | "white";
export type Edit =
  | { kind: "text"; page: number; x: number; y: number; text: string; size: number /* fraction of page width */; color: EditColor }
  | { kind: "highlight"; page: number; x: number; y: number; w: number; h: number; color: EditColor }
  | { kind: "whiteout"; page: number; x: number; y: number; w: number; h: number }
  | { kind: "ink"; page: number; points: [number, number][]; width: number /* fraction of page width */; color: EditColor }
  | { kind: "image"; page: number; x: number; y: number; w: number; h: number; png: Uint8Array };

export interface EditOptions { edits: Edit[] }
export const DEFAULTS: EditOptions = { edits: [] };

export const RGB: Record<EditColor, [number, number, number]> = {
  black: [0.1, 0.1, 0.12], blue: [0.1, 0.3, 0.8], red: [0.82, 0.12, 0.12],
  yellow: [1, 0.87, 0.2], green: [0.35, 0.85, 0.4], white: [1, 1, 1],
};
export const CSS: Record<EditColor, string> = {
  black: "#1a1a1f", blue: "#1a4dcc", red: "#d11f1f", yellow: "#ffde33", green: "#59d966", white: "#ffffff",
};
