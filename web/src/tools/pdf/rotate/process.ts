import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { outputName } from "@/core/output/naming";
import { loadPdf } from "../_shared/loadPdf";
import { rotatePages } from "../_shared/pages";
import { parseRanges, uniquePages } from "../_shared/ranges";

export interface RotateOptions { angle: 90 | 180 | 270; pages: string /* empty = all */ }
export const DEFAULTS: RotateOptions = { angle: 90, pages: "" };

export const processor: ToolProcessor<RotateOptions> = {
  async run(files, o, ctx) {
    if (files.length === 0) throw new ToolError("Add a PDF to rotate.");
    const out = [];
    for (const [i, file] of files.entries()) {
      ctx.progress(i / files.length, `Rotating ${file.name}`);
      const doc = await loadPdf(file);
      const indices = o.pages.trim() ? uniquePages(parseRanges(o.pages, doc.getPageCount())) : undefined;
      rotatePages(doc, o.angle, indices);
      out.push({ name: outputName(file.name, "rotated"), type: "application/pdf", data: bytesToBlob(await doc.save(), "application/pdf") });
    }
    ctx.progress(1);
    return out;
  },
};
