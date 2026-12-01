export type NumberPosition = "bottom-center" | "bottom-right" | "bottom-left" | "top-right" | "top-center";
export type NumberFormat = "n" | "page-n" | "n-of-total" | "page-n-of-total";
export interface PageNumberOptions { position: NumberPosition; format: NumberFormat; start: number; size: number; skipFirst: boolean }
export const DEFAULTS: PageNumberOptions = { position: "bottom-center", format: "n", start: 1, size: 11, skipFirst: false };

export function label(format: NumberFormat, n: number, total: number): string {
  switch (format) {
    case "n": return String(n);
    case "page-n": return `Page ${n}`;
    case "n-of-total": return `${n} / ${total}`;
    case "page-n-of-total": return `Page ${n} of ${total}`;
  }
}
