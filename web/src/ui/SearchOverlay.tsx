"use client";
import "@/tools";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { allTools } from "@/core/registry/registry";
import { searchTools } from "@/core/registry/search";
import { Icon } from "./icons";

export const OPEN_SEARCH_EVENT = "utilityos:open-search";

export function SearchOverlay() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener(OPEN_SEARCH_EVENT, onOpen); };
  }, []);

  const results = query.trim() ? searchTools(query) : allTools();
  const go = (slug: string) => { setOpen(false); setQuery(""); router.push(`/${slug}/`); };

  return (
    <Command.Dialog open={open} onOpenChange={setOpen} label="Search tools" shouldFilter={false} className="cmdk" overlayClassName="cmdk-overlay">
      <div className="cmdk-input-row">
        <Icon name="search" size={18} />
        <Command.Input value={query} onValueChange={setQuery} placeholder="Search tools…" className="cmdk-input" />
        <kbd className="kbd">esc</kbd>
      </div>
      <Command.List className="cmdk-list">
        <Command.Empty className="cmdk-empty">No tools match “{query}”.</Command.Empty>
        {results.map((t) => (
          <Command.Item key={t.id} value={t.id} onSelect={() => go(t.slug)} className="cmdk-item">
            <span className={`tile-icon cat-${t.category}`}><Icon name={t.icon} size={16} /></span>
            <span className="cmdk-item-name">{t.name}</span>
            <span className="muted cmdk-item-desc">{t.description}</span>
          </Command.Item>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}
