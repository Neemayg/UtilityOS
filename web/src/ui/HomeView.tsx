"use client";
import "@/tools";
import { useEffect, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { allTools, toolById } from "@/core/registry/registry";
import { searchTools } from "@/core/registry/search";
import { listFavourites, listRecents } from "@/core/storage/prefs";
import type { ToolManifest } from "@/core/registry/types";
import { CATEGORIES } from "./categories";
import { ToolTile } from "./ToolTile";
import { ToolPicker } from "./ToolPicker";
import { Icon } from "./icons";
import Link from "next/link";
import { PRESETS } from "@/core/workflows/presets";

function Row({ title, tools }: { title: string; tools: ToolManifest[] }) {
  if (tools.length === 0) return null;
  return (
    <section className="home-section">
      <h2 className="section-title">{title}</h2>
      <div className="tile-grid">{tools.map((t) => <ToolTile key={t.id} tool={t} />)}</div>
    </section>
  );
}

export function HomeView() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [favs, setFavs] = useState<ToolManifest[]>([]);
  const [recents, setRecents] = useState<ToolManifest[]>([]);
  const [dropped, setDropped] = useState<File[] | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const resolve = (ids: string[]) => ids.map(toolById).filter((t): t is ToolManifest => !!t);
    listFavourites().then((ids) => setFavs(resolve(ids))).catch(() => {});
    listRecents().then((ids) => setRecents(resolve(ids))).catch(() => {});
  }, []);

  const results = query.trim() ? searchTools(query) : [];
  const tools = allTools();

  return (
    <main
      className="home"
      onDragOver={(e: DragEvent) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={(e: DragEvent) => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={(e: DragEvent) => { e.preventDefault(); setDragging(false); const f = Array.from(e.dataTransfer.files); if (f.length) setDropped(f); }}
    >
      <section className="hero">
        <h1>What do you want to do?</h1>
        <p className="muted hero-sub">Private file tools that run in your browser. Nothing is uploaded.</p>
        <div className="hero-search">
          <Icon name="search" size={20} />
          <input
            type="search"
            aria-label="Search tools"
            placeholder="Merge, compress, convert…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && results[0]) router.push(`/${results[0].slug}/`); }}
          />
        </div>
        {query.trim() && (
          <ul className="hero-results" aria-label="Search results">
            {results.length === 0 && <li className="muted">No tools match “{query}”.</li>}
            {results.map((t) => (
              <li key={t.id}><a href={`/${t.slug}/`} onClick={(e) => { e.preventDefault(); router.push(`/${t.slug}/`); }}>
                <span className={`tile-icon cat-${t.category}`}><Icon name={t.icon} size={16} /></span>{t.name}
              </a></li>
            ))}
          </ul>
        )}
      </section>

      <Row title="Favourites" tools={favs} />
      <Row title="Recent" tools={recents} />
      {CATEGORIES.map((c) => <Row key={c.id} title={c.label} tools={tools.filter((t) => t.category === c.id)} />)}
      <section className="home-section">
        <div className="section-head"><h2 className="section-title">Workflows</h2><Link href="/workflows/" className="btn btn-plain">All workflows</Link></div>
        <div className="tile-grid">
          {PRESETS.slice(0, 3).map((w) => (
            <Link key={w.id} href={`/workflows/run/?id=${encodeURIComponent(w.id)}`} className="tile">
              <span className="tile-icon cat-workflow"><Icon name="workflow" size={20} /></span>
              <span className="tile-name">{w.name}</span>
              <span className="tile-desc">{w.description}</span>
            </Link>
          ))}
        </div>
      </section>

      {dragging && <div className="drop-overlay"><p>Drop files to see what you can do</p></div>}
      {dropped && <ToolPicker files={dropped} onClose={() => setDropped(null)} />}
    </main>
  );
}
