import type { ToolManifest } from "./types";

const tools = new Map<string, ToolManifest>();

export function registerTool(m: ToolManifest): void {
  if (tools.has(m.id)) throw new Error(`Duplicate tool id: ${m.id}`);
  for (const t of tools.values()) {
    if (t.slug === m.slug) throw new Error(`Duplicate tool slug: ${m.slug}`);
  }
  tools.set(m.id, m);
}

/** Listed tools (hidden internal tools excluded unless asked). */
export function allTools(includeHidden = false): ToolManifest[] {
  return [...tools.values()].filter((t) => includeHidden || !t.hidden);
}

export function toolById(id: string): ToolManifest | undefined {
  return tools.get(id);
}

export function toolBySlug(slug: string): ToolManifest | undefined {
  return allTools().find((t) => t.slug === slug);
}

export function mimeMatches(type: string, pattern: string): boolean {
  if (pattern === "*/*") return true;
  if (pattern.endsWith("/*")) return type.startsWith(pattern.slice(0, -1));
  return type === pattern;
}

/** Tools that accept every given file; single-file tools only when exactly one file is given. */
export function toolsAccepting(files: { type: string }[]): ToolManifest[] {
  if (files.length === 0) return [];
  return allTools().filter(
    (t) =>
      (t.multiple || files.length === 1) &&
      files.every((f) => t.accepts.some((p) => mimeMatches(f.type, p))),
  );
}

/** Test-only: empty the registry. */
export function __resetRegistry(): void {
  tools.clear();
}
