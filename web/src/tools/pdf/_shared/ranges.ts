import { ToolError } from "@/core/registry/types";

/**
 * Parses page ranges like "1-3, 5, 8-" (1-based, inclusive) against a page count.
 * Returns groups of 0-based indices, one group per comma-separated part, in the order written.
 * "8-" means 8 to the end; "-3" means 1 to 3.
 */
export function parseRanges(input: string, pageCount: number): number[][] {
  const parts = input.split(",").map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) throw new ToolError("Enter the pages you want, e.g. 1-3, 5.");
  return parts.map((part) => {
    const m = /^(\d*)\s*(?:-\s*(\d*))?$/.exec(part);
    if (!m || (m[1] === "" && (m[2] === undefined || m[2] === ""))) throw new ToolError(`“${part}” isn't a page or range. Use numbers like 2 or 4-7.`);
    const start = m[1] === "" ? 1 : Number(m[1]);
    const end = m[2] === undefined ? start : m[2] === "" ? pageCount : Number(m[2]);
    if (start < 1 || end < 1) throw new ToolError("Page numbers start at 1.");
    if (start > pageCount || end > pageCount) throw new ToolError(`This PDF has ${pageCount} page${pageCount === 1 ? "" : "s"}; “${part}” goes past the end.`);
    if (start > end) throw new ToolError(`“${part}” is backwards. Write it as ${end}-${start}.`);
    return Array.from({ length: end - start + 1 }, (_, i) => start - 1 + i);
  });
}

/** Flattens groups and removes duplicates, keeping first occurrence order. */
export function uniquePages(groups: number[][]): number[] {
  return [...new Set(groups.flat())];
}
