import { PDFDocument, PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup, PDFOptionList, PDFName, PDFDict, type PDFField } from "pdf-lib";

export type FieldValue = string | boolean | string[];
export interface FieldInfo {
  name: string; label: string; page: number | null; readOnly: boolean;
  type: "text" | "checkbox" | "dropdown" | "radio" | "list" | "other";
  value: FieldValue; options?: string[]; multiline?: boolean; maxLength?: number;
}

/** "employee_first-name.1" → "Employee first name 1" — field names are often all a form gives us. */
export function prettify(name: string): string {
  const leaf = name.split(".").filter((p) => !/^\d+$/.test(p) && !/^#?subform/i.test(p) && !/^page\d*$/i.test(p) && !/^topmostSubform/i.test(p)).pop() ?? name;
  const words = leaf.replace(/\[\d+\]/g, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_\-.]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : name;
}

export function hasXfa(doc: PDFDocument): boolean {
  const af = doc.catalog.lookup(PDFName.of("AcroForm"));
  return af instanceof PDFDict && af.has(PDFName.of("XFA"));
}

function pageOf(doc: PDFDocument, f: PDFField): number | null {
  const ref = f.acroField.getWidgets()[0]?.P();
  if (!ref) return null;
  const i = doc.getPages().findIndex((p) => p.ref === ref);
  return i < 0 ? null : i;
}

export function listFields(doc: PDFDocument): FieldInfo[] {
  const form = doc.getForm();
  return form.getFields().map((f) => {
    const base = { name: f.getName(), label: prettify(f.getName()), page: pageOf(doc, f), readOnly: f.isReadOnly() };
    if (f instanceof PDFTextField) return { ...base, type: "text", value: f.getText() ?? "", multiline: f.isMultiline(), maxLength: f.getMaxLength() };
    if (f instanceof PDFCheckBox) return { ...base, type: "checkbox", value: f.isChecked() };
    if (f instanceof PDFDropdown) return { ...base, type: "dropdown", value: f.getSelected()[0] ?? "", options: f.getOptions() };
    if (f instanceof PDFRadioGroup) return { ...base, type: "radio", value: f.getSelected() ?? "", options: f.getOptions() };
    if (f instanceof PDFOptionList) return { ...base, type: "list", value: f.getSelected(), options: f.getOptions() };
    return { ...base, type: "other", value: "" }; // signature and button fields
  });
}
