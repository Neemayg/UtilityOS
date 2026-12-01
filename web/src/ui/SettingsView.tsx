"use client";
import { useEffect, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { getSetting, setSetting, clearAllData } from "@/core/storage/prefs";
import { OUTPUT_FOLDER_KEY, type DirHandle } from "@/core/output/save";
import { THEME_KEY, applyTheme } from "./theme";

type Picker = (o?: { mode?: "readwrite"; id?: string; startIn?: string }) => Promise<DirHandle>;

export function SettingsView() {
  const [folder, setFolder] = useState<DirHandle | null>(null);
  const [supported, setSupported] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    setSupported(typeof (window as unknown as { showDirectoryPicker?: Picker }).showDirectoryPicker === "function");
    getSetting<DirHandle | null>(OUTPUT_FOLDER_KEY, null).then(setFolder).catch(() => {});
  }, []);

  async function chooseFolder() {
    try {
      const pick = (window as unknown as { showDirectoryPicker: Picker }).showDirectoryPicker;
      const dir = await pick({ mode: "readwrite", id: "utilityos-output", startIn: "downloads" });
      await setSetting(OUTPUT_FOLDER_KEY, dir);
      setFolder(dir);
    } catch { /* user cancelled */ }
  }

  async function clearAll() {
    await clearAllData();
    try { localStorage.removeItem(THEME_KEY); } catch { /* ignore */ }
    applyTheme("system");
    setFolder(null);
    setConfirming(false);
    setCleared(true);
  }

  return (
    <main className="page">
      <h1>Settings</h1>
      <section>
        <h2 className="group-title">Appearance</h2>
        <div className="group"><div className="group-row"><span>Theme</span><ThemeToggle /></div></div>
      </section>
      <section>
        <h2 className="group-title">Saving results</h2>
        <div className="group">
          <div className="group-row">
            <div>
              <div>{folder ? <>Save to folder <strong>{folder.name}</strong></> : "Save to browser downloads"}</div>
              <div className="muted small">{supported ? "Pick a folder (e.g. Downloads/UtilityOS) and results are written there directly." : "Saving to a chosen folder needs Chrome or Edge."}</div>
            </div>
            <div className="row-actions">
              {folder && <button type="button" className="btn btn-plain" onClick={async () => { await setSetting(OUTPUT_FOLDER_KEY, null); setFolder(null); }}>Use downloads</button>}
              {supported && <button type="button" className="btn btn-secondary" onClick={chooseFolder}>{folder ? "Change…" : "Choose folder…"}</button>}
            </div>
          </div>
        </div>
      </section>
      <section>
        <h2 className="group-title">Your data</h2>
        <div className="group">
          <div className="group-row">
            <div>
              <div>Clear all UtilityOS data</div>
              <div className="muted small">Removes history, favourites, recent tools and settings from this browser.</div>
            </div>
            {confirming ? (
              <div className="row-actions">
                <button type="button" className="btn btn-plain" onClick={() => setConfirming(false)}>Cancel</button>
                <button type="button" className="btn btn-danger" onClick={clearAll}>Clear everything</button>
              </div>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={() => { setCleared(false); setConfirming(true); }}>Clear…</button>
            )}
          </div>
        </div>
        {cleared && <p className="muted small" role="status">All UtilityOS data on this browser was cleared.</p>}
      </section>
    </main>
  );
}
