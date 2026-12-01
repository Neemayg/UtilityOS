import { StandardFonts, PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup, PDFOptionList } from "pdf-lib";
import { ToolError, type ToolProcessor } from "@/core/registry/types";
import { bytesToBlob } from "@/core/output/bytes";
import { outputName } from "@/core/output/naming";
import { loadPdf } from "../_shared/loadPdf";
import { assertWinAnsi } from "../_shared/text";
import { prettify, hasXfa, type FieldValue } from "./fields";

export interface FillOptions { values: Record<string, FieldValue>; flatten: boolean }
export const DEFAULTS: FillOptions = { values: {}, flatten: false };

export const processor: ToolProcessor<FillOptions> = {
  async run(files, o, ctx) {
    const file = files[0];
    if (!file) throw new ToolError("Add a PDF.");
    const doc = await loadPdf(file);
    const form = doc.getForm();
    if (form.getFields().length === 0) throw new ToolError(`“${file.name}” has no fillable fields. Use Edit PDF to type on it instead.`, file.name);
    if (hasXfa(doc)) form.deleteXFA(); // XFA would override what we fill in some viewers
    ctx.progress(0.2, "Filling in fields");
    for (const [name, v] of Object.entries(o.values)) {
      const f = form.getFieldMaybe(name);
      if (!f || f.isReadOnly()) continue;
      const label = prettify(name);
      try {
        if (f instanceof PDFTextField && typeof v === "string") {
          assertWinAnsi(v, `“${label}”`);
          const max = f.getMaxLength();
          f.setText(max !== undefined && v.length > max ? v.slice(0, max) : v || undefined);
        } else if (f instanceof PDFCheckBox && typeof v === "boolean") {
          if (v) f.check(); else f.uncheck();
        } else if ((f instanceof PDFDropdown || f instanceof PDFRadioGroup) && typeof v === "string") {
          if (v) f.select(v); else if (f instanceof PDFDropdown) f.clear(); else f.clear();
        } else if (f instanceof PDFOptionList && Array.isArray(v)) {
          if (v.length) f.select(v); else f.clear();
        }
      } catch (e) {
        if (e instanceof ToolError) throw e;
        throw new ToolError(`“${label}” couldn't be filled in.`);
      }
    }
    ctx.progress(0.6, "Drawing the filled-in values");
    const font = await doc.embedFont(StandardFonts.Helvetica);
    form.updateFieldAppearances(font);
    if (o.flatten) form.flatten();
    ctx.progress(1);
    return [{ name: outputName(file.name, o.flatten ? "filled, flattened" : "filled"), type: "application/pdf", data: bytesToBlob(await doc.save(), "application/pdf") }];
  },
};
