import { allTools } from "./registry";
import type { ToolManifest } from "./types";

function isSubsequence(q: string, text: string): boolean {
  let i = 0;
  for (const ch of text) if (ch === q[i]) i++;
  return i === q.length;
}

/** Score one query token against one text: exact > prefix > word prefix > substring > subsequence. */
function scoreToken(token: string, text: string): number {
  const t = text.toLowerCase();
  if (t === token) return 100;
  if (t.startsWith(token)) return 80;
  if (t.split(/[\s\-_/]+/).some((w) => w.startsWith(token))) return 60;
  if (t.includes(token)) return 40;
  if (token.length >= 3 && isSubsequence(token, t)) return 10;
  return 0;
}

function scoreTool(tokens: string[], tool: ToolManifest): number {
  let total = 0;
  for (const token of tokens) {
    const best = Math.max(
      scoreToken(token, tool.name) * 3,
      ...tool.keywords.map((k) => scoreToken(token, k) * 2),
      scoreToken(token, tool.description),
    );
    if (best === 0) return 0; // every token must match something
    total += best;
  }
  return total;
}

export function searchTools(query: string): ToolManifest[] {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  return allTools()
    .map((tool) => ({ tool, score: scoreTool(tokens, tool) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name))
    .map((r) => r.tool);
}
