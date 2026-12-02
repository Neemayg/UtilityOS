import type { ToolManifest } from "@/core/registry/types";
export const ocr: ToolManifest = {
  id: "ocr", slug: "ocr", name: "Recognize text (OCR)",
  description: "Turn scans and photos of documents into searchable PDFs or plain text.",
  category: "convert", icon: "ocr",
  keywords: ["ocr", "scan", "scanned", "searchable", "text recognition", "extract text", "copy text", "image to text", "photo to text"],
  accepts: ["application/pdf", "image/jpeg", "image/png", "image/webp"], multiple: true, minFiles: 1, workflowStep: true,
  actionLabel: (n) => (n > 1 ? `Recognize text in ${n} files` : "Recognize text"),
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
