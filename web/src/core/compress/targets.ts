/**
 * Size targets shared by every compressor (Neemay, 02 Dec 2026):
 *   Light    ≈ 75% of the original  (3 MB → 2–2.5 MB)
 *   Balanced ≈ 50%                  (3 MB → 1–2 MB, 2 MB → ~1.5 MB… ~1 MB)
 *   Strong   ≈ 25–30%               (3 MB → 0.5–1 MB, 2 MB → 0.5–1 MB)
 * Each compressor picks the *gentlest* setting whose result is at or below `aim`,
 * so quality is as high as the target allows.
 */
export type Level = "low" | "balanced" | "strong";
export const TARGETS: Record<Level, { aim: number; hi: number; label: string }> = {
  low: { aim: 0.75, hi: 0.85, label: "Light" },
  balanced: { aim: 0.5, hi: 0.67, label: "Balanced" },
  strong: { aim: 0.28, hi: 0.34, label: "Strong" },
};
export const LEVEL_OPTIONS = (["low", "balanced", "strong"] as const).map((value) => ({ value, label: TARGETS[value].label }));

export function targetBytes(size: number, level: Level): number {
  return Math.round(size * TARGETS[level].aim);
}

/** "≈ 1.5 MB (−50%)" style hint for the options panel. */
export function levelHint(level: Level): string {
  const pct = Math.round((1 - TARGETS[level].aim) * 100);
  return { low: `About ${pct}% smaller. Best quality.`, balanced: `About ${pct}% smaller. Good for sharing.`, strong: `About ${pct}% smaller. Smallest file; images look softer.` }[level];
}

/** Binary search on a monotone setting: the lowest index in [0, n) for which `fits(i)` is true (or n−1). */
export async function firstFitting(n: number, fits: (i: number) => Promise<boolean>): Promise<{ index: number; fit: boolean }> {
  let lo = 0, hi = n - 1, best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (await fits(mid)) { best = mid; hi = mid - 1; } else lo = mid + 1;
  }
  return best >= 0 ? { index: best, fit: true } : { index: n - 1, fit: false };
}
