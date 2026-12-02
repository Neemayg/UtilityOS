import Link from "next/link";
import type { ToolManifest } from "@/core/registry/types";
import { Icon } from "./icons";

/** One tool as a compact row: coloured icon, name, one line of description. */
export function ToolTile({ tool }: { tool: ToolManifest }) {
  return (
    <Link href={`/${tool.slug}/`} className="tool-row">
      <span className={`tile-icon cat-${tool.category}`}><Icon name={tool.icon} size={17} /></span>
      <span className="tool-row-text">
        <span className="tool-row-name">{tool.name}</span>
        <span className="tool-row-desc">{tool.description}</span>
      </span>
    </Link>
  );
}

/** Small pill for favourites and recents. */
export function ToolChip({ tool }: { tool: ToolManifest }) {
  return (
    <Link href={`/${tool.slug}/`} className="tool-chip">
      <span className={`tile-icon tile-icon-sm cat-${tool.category}`}><Icon name={tool.icon} size={12} /></span>
      {tool.name}
    </Link>
  );
}
