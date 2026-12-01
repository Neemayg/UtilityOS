// @vitest-environment node
import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { processor } from "./process";
import { listFields, prettify } from "./fields";
import { makeFormPdf, makePdf, file } from "@/test/pdfFixtures";

const ctx = { progress: () => {}, signal: new AbortController().signal };

describe("fill form", () => {
  it("prettifies field names", () => {
    expect(prettify("topmostSubform[0].Page1[0].employee_first-name[0]")).toBe("Employee first name");
    expect(prettify("agreeTerms")).toBe("Agree Terms");
  });
  it("lists every field with its type, page and options", async () => {
    const fields = listFields(await PDFDocument.load(await makeFormPdf()));
    expect(fields.map((f) => [f.name, f.type, f.page])).toEqual([
      ["applicant.first_name", "text", 0], ["notes", "text", 0], ["agreeTerms", "checkbox", 0], ["country", "dropdown", 0], ["size", "radio", 0],
    ]);
    expect(fields.find((f) => f.name === "country")!.options).toEqual(["India", "Japan", "Peru"]);
    expect(fields.find((f) => f.name === "notes")!.multiline).toBe(true);
  });
  it("fills values that read back, and can flatten", async () => {
    const values = { "applicant.first_name": "Neemay", notes: "Line one\nLine two", agreeTerms: true, country: "Japan", size: "L" };
    const [out] = await processor.run([file(await makeFormPdf(), "form.pdf")], { values, flatten: false }, ctx);
    expect(out!.name).toBe("form (filled).pdf");
    const form = (await PDFDocument.load(await out!.data.arrayBuffer())).getForm();
    expect(form.getTextField("applicant.first_name").getText()).toBe("Neemay");
    expect(form.getCheckBox("agreeTerms").isChecked()).toBe(true);
    expect(form.getDropdown("country").getSelected()).toEqual(["Japan"]);
    expect(form.getRadioGroup("size").getSelected()).toBe("L");
    const [flat] = await processor.run([file(await makeFormPdf(), "form.pdf")], { values, flatten: true }, ctx);
    expect((await PDFDocument.load(await flat!.data.arrayBuffer())).getForm().getFields()).toHaveLength(0);
  });
  it("explains PDFs without fields and unsupported characters", async () => {
    await expect(processor.run([file(await makePdf("A", 1), "plain.pdf")], { values: {}, flatten: false }, ctx)).rejects.toThrow(/no fillable fields/);
    await expect(processor.run([file(await makeFormPdf(), "f.pdf")], { values: { notes: "日本" }, flatten: false }, ctx)).rejects.toThrow(/“Notes” contains characters/);
  });
});
