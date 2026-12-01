import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { outputName } from "@/core/output/naming";
import { loadPdf } from "../_shared/loadPdf";
import { copyPages } from "../_shared/pages";
import { parseRanges, uniquePages } from "../_shared/ranges";

export interface ExtractOptions { pages: string; mode: "keep" | "remove" }
export const DEFAULTS: ExtractOptions = { pages: "", mode: "keep" };

export const processor: ToolProcessor<ExtractOptions> = {
  async run(files, o, ctx) {
    const file = files[0];
    if (!file) throw new ToolError("Add a PDF.");
    const src = await loadPdf(file);
    const n = src.getPageCount();
    const chosen = uniquePages(parseRanges(o.pages, n));
    const indices = o.mode === "keep" ? chosen : [...Array(n).keys()].filter((i) => !chosen.includes(i));
    if (indices.length === 0) throw new ToolError("That would remove every page. Keep at least one.");
    ctx.progress(0.5, "Building PDF");
    const bytes = await copyPages(src, indices);
    ctx.progress(1);
    return [{ name: outputName(file.name, o.mode === "keep" ? "extracted" : "pages removed"), type: "application/pdf", data: bytesToBlob(bytes, "application/pdf") }];
  },
};
