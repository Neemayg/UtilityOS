import { PDFDocument, StandardFonts } from "pdf-lib";

export async function pdfBuffer(pages: number, size: [number, number] = [300, 200]): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) doc.addPage(size).drawText(`page ${i}`, { x: 20, y: 20, size: 12, font });
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}

export async function encryptedPdfBuffer(): Promise<Buffer> {
  const text = (await pdfBuffer(1)).toString("latin1").replace(/trailer\s*<<\s*/, (m) => `${m}/Encrypt 1 0 R\n`);
  return Buffer.from(text, "latin1");
}

export const pdfFile = (name: string, buffer: Buffer) => ({ name, mimeType: "application/pdf", buffer });
