import { PDFDocument } from "pdf-lib";
import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { outputName } from "@/core/output/naming";
import { bytesToBlob } from "@/core/output/bytes";
import { loadPdf } from "../_shared/loadPdf";

export const processor: ToolProcessor<Record<string, never>> = {
  async run(files, _options, ctx) {
    if (files.length < 2) throw new ToolError("Add at least 2 PDFs to merge.");
    const merged = await PDFDocument.create();
    for (const [i, file] of files.entries()) {
      ctx.progress(i / files.length, `Adding ${file.name}`);
      const src = await loadPdf(file);
      const pages = await merged.copyPages(src, src.getPageIndices());
      pages.forEach((p) => merged.addPage(p));
    }
    ctx.progress(0.95, "Saving");
    const bytes = await merged.save();
    ctx.progress(1);
    return [{ name: outputName(files[0]!.name, "merged"), type: "application/pdf", data: bytesToBlob(bytes, "application/pdf") }];
  },
};
