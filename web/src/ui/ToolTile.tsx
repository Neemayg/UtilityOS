import Link from "next/link";
import type { ToolManifest } from "@/core/registry/types";
import { Icon } from "./icons";

export function ToolTile({ tool }: { tool: ToolManifest }) {
  return (
    <Link href={`/${tool.slug}/`} className="tile">
      <span className={`tile-icon cat-${tool.category}`}><Icon name={tool.icon} size={20} /></span>
      <span className="tile-name">{tool.name}</span>
      <span className="tile-desc">{tool.description}</span>
    </Link>
  );
}
