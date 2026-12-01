import { PDFDocument, StandardFonts } from "pdf-lib";

/** Builds an in-memory PDF whose pages each say "<label> page N". */
export async function makePdf(label: string, pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) {
    const page = doc.addPage([300, 200]);
    page.drawText(`${label} page ${i}`, { x: 20, y: 100, size: 18, font });
  }
  return doc.save({ useObjectStreams: false });
}

/** A PDF whose trailer declares encryption (pdf-lib refuses to load it). */
export async function makeEncryptedPdf(): Promise<Uint8Array> {
  const text = new TextDecoder("latin1").decode(await makePdf("secret", 1));
  const patched = text.replace(/trailer\s*<<\s*/, (m) => `${m}/Encrypt 1 0 R\n`);
  return Uint8Array.from(patched, (c) => c.charCodeAt(0));
}

export function file(bytes: Uint8Array | string, name: string, type = "application/pdf"): File {
  return new File([typeof bytes === "string" ? bytes : new Uint8Array(bytes)], name, { type });
}
