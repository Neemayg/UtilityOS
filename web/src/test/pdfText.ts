import { PDFDocument, PDFRawStream, PDFArray, PDFName } from "pdf-lib";
import { unzlibSync } from "fflate";

/** Decoded content-stream operators of every page, concatenated (for asserting drawn text). */
export async function pageContents(bytes: ArrayBuffer | Uint8Array): Promise<string[]> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map((p) => {
    const c = p.node.Contents();
    const streams = c instanceof PDFArray ? c.asArray().map((r) => doc.context.lookup(r)) : [c];
    return streams.map((s) => {
      if (!(s instanceof PDFRawStream)) return "";
      const filtered = s.dict.lookup(PDFName.of("Filter")) === PDFName.of("FlateDecode");
      return new TextDecoder("latin1").decode(filtered ? unzlibSync(s.contents) : s.contents);
    }).join("\n");
  });
}

/** pdf-lib writes standard-font text as hex strings: <50616765> for "Page". */
export const hex = (s: string) => `<${Array.from(s, (c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("").toUpperCase()}>`;
