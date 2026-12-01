import Dexie, { type Table } from "dexie";

export interface FileMeta { name: string; size: number }

export interface HistoryEntry {
  id?: number;
  toolId: string;
  at: number; // epoch ms
  inputs: FileMeta[];
  outputs: FileMeta[];
  status: "ok" | "error";
  error?: string;
  /** Extra context shown in History, e.g. the workflow's name. */
  label?: string;
}

export interface Favourite { toolId: string; addedAt: number }
export interface Recent { toolId: string; usedAt: number }
export interface Setting { key: string; value: unknown }
export interface SavedWorkflow { id?: number; name: string; steps: { toolId: string; options: unknown }[]; createdAt: number }

class UtilityDB extends Dexie {
  history!: Table<HistoryEntry, number>;
  favourites!: Table<Favourite, string>;
  recents!: Table<Recent, string>;
  settings!: Table<Setting, string>;
  workflows!: Table<SavedWorkflow, number>;
  constructor() {
    super("utilityos");
    this.version(1).stores({
      history: "++id, at, toolId",
      favourites: "toolId, addedAt",
      recents: "toolId, usedAt",
      settings: "key",
    });
    this.version(2).stores({ workflows: "++id, name, createdAt" });
  }
}

export const db = new UtilityDB();
