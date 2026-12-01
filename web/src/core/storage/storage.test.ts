import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { db } from "./db";
import { addHistory, listHistory, pruneHistory } from "./history";
import { toggleFavourite, listFavourites, touchRecent, listRecents, getSetting, setSetting, clearAllData } from "./prefs";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 1);

describe("storage", () => {
  beforeEach(async () => {
    await clearAllData();
  });

  it("prunes history older than 30 days only", async () => {
    await addHistory({ toolId: "a", at: NOW - 31 * DAY, inputs: [], outputs: [], status: "ok" });
    await addHistory({ toolId: "b", at: NOW - 29 * DAY, inputs: [], outputs: [], status: "ok" });
    expect(await pruneHistory(NOW)).toBe(1);
    expect((await listHistory()).map((h) => h.toolId)).toEqual(["b"]);
  });

  it("stores only file names and sizes", async () => {
    const withExtra = { name: "a.pdf", size: 10, data: new Blob(["secret"]) } as unknown as { name: string; size: number };
    await addHistory({ toolId: "pdf.merge", at: NOW, inputs: [withExtra], outputs: [], status: "ok" });
    const [entry] = await db.history.toArray();
    expect(entry?.inputs).toEqual([{ name: "a.pdf", size: 10 }]);
  });

  it("lists history newest first", async () => {
    await addHistory({ toolId: "old", at: NOW - DAY, inputs: [], outputs: [], status: "ok" });
    await addHistory({ toolId: "new", at: NOW, inputs: [], outputs: [], status: "ok" });
    expect((await listHistory()).map((h) => h.toolId)).toEqual(["new", "old"]);
  });

  it("toggles favourites", async () => {
    expect(await toggleFavourite("pdf.merge")).toBe(true);
    expect(await listFavourites()).toEqual(["pdf.merge"]);
    expect(await toggleFavourite("pdf.merge")).toBe(false);
    expect(await listFavourites()).toEqual([]);
  });

  it("recents de-duplicate and keep the latest 6", async () => {
    for (let i = 0; i < 8; i++) await touchRecent(`t${i}`, NOW + i);
    await touchRecent("t0", NOW + 100);
    expect(await listRecents()).toEqual(["t0", "t7", "t6", "t5", "t4", "t3"]);
  });

  it("settings fall back and persist", async () => {
    expect(await getSetting("theme", "system")).toBe("system");
    await setSetting("theme", "dark");
    expect(await getSetting("theme", "system")).toBe("dark");
  });
});
