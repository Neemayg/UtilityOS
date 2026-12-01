import { db, type HistoryEntry } from "./db";

export const HISTORY_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export async function addHistory(e: Omit<HistoryEntry, "id">): Promise<void> {
  // Store metadata only — never file contents.
  await db.history.add({
    toolId: e.toolId,
    at: e.at,
    inputs: e.inputs.map(({ name, size }) => ({ name, size })),
    outputs: e.outputs.map(({ name, size }) => ({ name, size })),
    status: e.status,
    ...(e.error ? { error: e.error } : {}),
    ...(e.label ? { label: e.label } : {}),
  });
}

export async function listHistory(): Promise<HistoryEntry[]> {
  return db.history.orderBy("at").reverse().toArray();
}

/** Deletes entries older than 30 days; returns how many were removed. */
export async function pruneHistory(now = Date.now()): Promise<number> {
  return db.history.where("at").below(now - HISTORY_RETENTION_MS).delete();
}

export async function clearHistory(): Promise<void> {
  await db.history.clear();
}
