import { ToolError, type ToolProcessor, type OutputFile } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { loadPdf } from "../_shared/loadPdf";
import { copyPages } from "../_shared/pages";
import { parseRanges } from "../_shared/ranges";
import type { SplitOptions } from "./options";

function baseName(name: string) { return name.replace(/\.pdf$/i, ""); }
const label = (g: number[]) => (g.length === 1 ? `page ${g[0]! + 1}` : `pages ${g[0]! + 1}-${g.at(-1)! + 1}`);

export const processor: ToolProcessor<SplitOptions> = {
  async run(files, o, ctx) {
    const file = files[0];
    if (!file) throw new ToolError("Add a PDF to split.");
    const src = await loadPdf(file);
    const n = src.getPageCount();
    let groups: number[][];
    if (o.mode === "each") groups = Array.from({ length: n }, (_, i) => [i]);
    else if (o.mode === "every") {
      const k = Math.floor(o.every);
      if (!(k >= 1)) throw new ToolError("Enter how many pages each part should have (1 or more).");
      groups = Array.from({ length: Math.ceil(n / k) }, (_, i) => Array.from({ length: Math.min(k, n - i * k) }, (_, j) => i * k + j));
    } else groups = parseRanges(o.ranges, n);
    if (groups.length === 1 && groups[0]!.length === n) throw new ToolError("That would give the same PDF back. Choose fewer pages per part.");
    const out: OutputFile[] = [];
    for (const [i, g] of groups.entries()) {
      ctx.progress(i / groups.length, `Creating part ${i + 1} of ${groups.length}`);
      out.push({ name: `${baseName(file.name)} (${label(g)}).pdf`, type: "application/pdf", data: bytesToBlob(await copyPages(src, g), "application/pdf") });
    }
    ctx.progress(1);
    return out;
  },
};
