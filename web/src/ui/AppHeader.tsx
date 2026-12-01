"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { OPEN_SEARCH_EVENT } from "./SearchOverlay";
import { applyTheme, THEME_KEY } from "./theme";
import { Icon } from "./icons";

export function AppHeader() {
  const [mac, setMac] = useState(true);
  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
    try {
      const t = localStorage.getItem(THEME_KEY);
      if (t === "light" || t === "dark") applyTheme(t);
    } catch { /* ignore */ }
  }, []);
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Link href="/" className="brand">UtilityOS</Link>
        <nav className="app-nav">
          <button type="button" className="search-trigger" onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))}>
            <Icon name="search" size={15} /> <span>Search tools</span> <kbd className="kbd">{mac ? "⌘K" : "Ctrl K"}</kbd>
          </button>
          <Link href="/workflows/" className="nav-link" aria-label="Workflows"><Icon name="workflow" size={18} /></Link>
          <Link href="/history/" className="nav-link" aria-label="History"><Icon name="history" size={18} /></Link>
          <Link href="/settings/" className="nav-link" aria-label="Settings"><Icon name="settings" size={18} /></Link>
        </nav>
      </div>
    </header>
  );
}
