import { ToolError } from "@/core/registry/types";

/** Standard PDF fonts only cover Western characters (WinAnsi). Explain instead of failing obscurely. */
export function assertWinAnsi(text: string, what = "Text"): void {
  // eslint-disable-next-line no-control-regex
  if (/[^\x00-\xFF€‘’“”–—…•]/.test(text)) {
    throw new ToolError(`${what} contains characters (such as Hindi, Chinese or emoji) that aren't supported yet. Use English letters, numbers and common symbols.`);
  }
}

export type RGB = [number, number, number];
export const COLORS: Record<string, RGB> = { gray: [0.45, 0.45, 0.47], black: [0, 0, 0], red: [0.85, 0.15, 0.15], blue: [0.1, 0.35, 0.85] };
