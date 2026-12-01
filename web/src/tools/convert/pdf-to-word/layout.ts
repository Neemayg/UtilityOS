/** Rebuilds lines, paragraphs, headings and bullets from positioned PDF text runs. Pure; unit-tested. */

export interface TextRun { str: string; x: number; y: number; width: number; size: number }
export type BlockKind = "p" | "h1" | "h2" | "bullet";
export interface Block { kind: BlockKind; text: string }

interface Line { text: string; x: number; y: number; size: number; right: number }

const BULLET = /^\s*([•●◦▪■▸►\-–*]|\d{1,2}[.)])\s+/;

export function toLines(runs: TextRun[]): Line[] {
  const items = runs.filter((r) => r.str.length > 0).sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: { runs: TextRun[]; y: number; size: number }[] = [];
  for (const r of items) {
    const line = lines.find((l) => Math.abs(l.y - r.y) < Math.max(l.size, r.size) * 0.5);
    if (line) line.runs.push(r); else lines.push({ runs: [r], y: r.y, size: r.size });
  }
  return lines
    .map((l) => {
      const rs = l.runs.sort((a, b) => a.x - b.x);
      let text = "";
      let end = -Infinity;
      for (const r of rs) {
        const gap = r.x - end;
        if (text && gap > r.size * 0.2 && !text.endsWith(" ") && !r.str.startsWith(" ")) text += " ";
        text += r.str;
        end = r.x + r.width;
      }
      const size = Math.max(...rs.map((r) => r.size));
      return { text: text.replace(/\s+/g, " ").trim(), x: rs[0]!.x, y: l.y, size, right: end };
    })
    .filter((l) => l.text.length > 0)
    .sort((a, b) => b.y - a.y);
}

function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)]!;
}

/** Most common text size (weighted by characters) — the body size of the document. */
export function bodySize(lines: Line[]): number {
  const weights = new Map<number, number>();
  for (const l of lines) { const k = Math.round(l.size * 2) / 2; weights.set(k, (weights.get(k) ?? 0) + l.text.length); }
  let best = 0, bestW = -1;
  for (const [k, w] of weights) if (w > bestW) { best = k; bestW = w; }
  return best || median(lines.map((l) => l.size));
}

export function toBlocks(lines: Line[], body: number): Block[] {
  const blocks: Block[] = [];
  const maxRight = Math.max(...lines.map((l) => l.right), 0);
  let cur: { kind: BlockKind; text: string; last: Line } | null = null;
  const kindOf = (l: Line): BlockKind => (l.size >= body * 1.8 ? "h1" : l.size >= body * 1.25 ? "h2" : BULLET.test(l.text) ? "bullet" : "p");
  const flush = () => { if (cur) blocks.push({ kind: cur.kind, text: cur.text.trim() }); cur = null; };
  for (const l of lines) {
    const kind = kindOf(l);
    if (cur) {
      const gap = cur.last.y - l.y;
      const sameStyle = Math.abs(cur.last.size - l.size) < body * 0.15;
      const prevEndedShort = cur.last.right < maxRight * 0.75 && /[.:!?]$/.test(cur.last.text);
      const continues = kind !== "bullet" && (cur.kind === "p" || cur.kind === "bullet" || kind === cur.kind) && sameStyle && gap < l.size * 1.8 && !prevEndedShort;
      if (continues) {
        const prev = cur.text;
        cur.text = /[A-Za-z]-$/.test(prev) && /^[a-z]/.test(l.text) ? prev.slice(0, -1) + l.text : `${prev} ${l.text}`;
        cur.last = l;
        continue;
      }
      flush();
    }
    cur = { kind, text: kind === "bullet" ? l.text.replace(BULLET, "") : l.text, last: l };
  }
  flush();
  return blocks;
}
