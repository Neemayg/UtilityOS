import { db } from "./db";

export async function toggleFavourite(toolId: string): Promise<boolean> {
  const existing = await db.favourites.get(toolId);
  if (existing) {
    await db.favourites.delete(toolId);
    return false;
  }
  await db.favourites.put({ toolId, addedAt: Date.now() });
  return true;
}

export async function listFavourites(): Promise<string[]> {
  return (await db.favourites.orderBy("addedAt").toArray()).map((f) => f.toolId);
}

export async function touchRecent(toolId: string, now = Date.now()): Promise<void> {
  await db.recents.put({ toolId, usedAt: now });
}

export async function listRecents(limit = 6): Promise<string[]> {
  return (await db.recents.orderBy("usedAt").reverse().limit(limit).toArray()).map((r) => r.toolId);
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key);
  return row === undefined ? fallback : (row.value as T);
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value });
}

export async function clearAllData(): Promise<void> {
  await Promise.all([db.history.clear(), db.favourites.clear(), db.recents.clear(), db.settings.clear(), db.workflows.clear()]);
}
