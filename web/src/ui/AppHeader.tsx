"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { OPEN_SEARCH_EVENT } from "./SearchOverlay";
import { Icon } from "./icons";
import { LogoMark } from "./Logo";
import { ThemeSwitch } from "./ThemeSwitch";

export function AppHeader() {
  const [mac, setMac] = useState(true);
  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
  }, []);
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Link href="/" className="brand" aria-label="UtilityOS home"><LogoMark /><span>UtilityOS</span></Link>
        <nav className="app-nav">
          <button type="button" className="search-trigger" onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))}>
            <Icon name="search" size={15} /> <span>Search tools</span> <kbd className="kbd">{mac ? "⌘K" : "Ctrl K"}</kbd>
          </button>
          <Link href="/workflows/" className="nav-link nav-text" aria-label="Workflows"><Icon name="workflow" size={16} /><span>Workflows</span></Link>
          <Link href="/history/" className="nav-link nav-text" aria-label="History"><Icon name="history" size={16} /><span>History</span></Link>
          <ThemeSwitch />
          <Link href="/settings/" className="nav-link" aria-label="Settings"><Icon name="settings" size={18} /></Link>
        </nav>
      </div>
    </header>
  );
}
