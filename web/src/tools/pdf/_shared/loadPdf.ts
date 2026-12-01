import { PDFDocument } from "pdf-lib";
import { ToolError } from "@/core/registry/types";

/** Loads a user PDF with friendly errors for encrypted and unreadable files. */
export async function loadPdf(file: File): Promise<PDFDocument> {
  let bytes: ArrayBuffer;
  try {
    bytes = await file.arrayBuffer();
  } catch {
    throw new ToolError(`“${file.name}” couldn't be read.`, file.name);
  }
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    const name = e instanceof Error ? e.name + " " + e.message : "";
    if (/encrypt/i.test(name)) {
      throw new ToolError(`“${file.name}” is password-protected. Open it with Unlock PDF first, then try again.`, file.name);
    }
    throw new ToolError(`“${file.name}” couldn't be read. It may be damaged.`, file.name);
  }
}
