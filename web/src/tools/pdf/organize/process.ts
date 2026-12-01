import { PDFDocument, degrees } from "pdf-lib";
import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { outputName } from "@/core/output/naming";
import { loadPdf } from "../_shared/loadPdf";
import type { OrganizeOptions } from "./options";

export const processor: ToolProcessor<OrganizeOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add a PDF.");
    if (o.pages.length === 0) throw new ToolError("Keep at least one page.");
    const sources: PDFDocument[] = [];
    for (const [i, f] of files.entries()) {
      ctx.progress((i / files.length) * 0.4, `Reading ${f.name}`);
      sources.push(await loadPdf(f));
    }
    const out = await PDFDocument.create();
    for (const [i, ref] of o.pages.entries()) {
      if (i % 10 === 0) ctx.progress(0.4 + (i / o.pages.length) * 0.5, `Page ${i + 1} of ${o.pages.length}`);
      const src = sources[ref.file];
      if (!src || ref.page < 0 || ref.page >= src.getPageCount()) throw new ToolError("A page in the layout no longer exists. Start over and try again.");
      const [page] = await out.copyPages(src, [ref.page]);
      page!.setRotation(degrees((((page!.getRotation().angle + ref.rotate) % 360) + 360) % 360));
      out.addPage(page!);
    }
    ctx.progress(0.95, "Saving");
    const bytes = await out.save();
    ctx.progress(1);
    return [{ name: outputName(files[0]!.name, "organized"), type: "application/pdf", data: bytesToBlob(bytes, "application/pdf") }];
  },
};
