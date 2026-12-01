// @vitest-environment node
import { describe, it, expect } from "vitest";
import { unzipSync, strFromU8 } from "fflate";
import { buildDocx } from "./docx";

describe("buildDocx", () => {
  it("writes a valid .docx with headings, paragraphs and bullets", async () => {
    const blob = await buildDocx([{ kind: "text", blocks: [{ kind: "h1", text: "Title" }, { kind: "p", text: "Body text." }, { kind: "bullet", text: "Point" }] }, { kind: "text", blocks: [{ kind: "p", text: "Page two" }] }], { width: 595, height: 842 });
    const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
    expect(Object.keys(files)).toContain("word/document.xml");
    const xml = strFromU8(files["word/document.xml"]!);
    for (const t of ["Title", "Body text.", "Point", "Page two"]) expect(xml).toContain(t);
    expect(xml).toContain('w:val="Heading1"');
    expect(xml).toContain("<w:br w:type=\"page\"/>");
    expect(xml).toContain('w:w="11900"'); // A4 width in twips
  });
});
