import type { ToolManifest } from "@/core/registry/types";
export const wordToPdf: ToolManifest = {
  id: "convert.word-to-pdf", slug: "word-to-pdf", name: "Word to PDF",
  description: "Turn a Word document (.docx) into a PDF with selectable text.",
  category: "convert", icon: "file-text",
  keywords: ["docx to pdf", "doc to pdf", "word", "convert", "print"],
  accepts: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  multiple: false, minFiles: 1, workflowStep: false,
  actionLabel: () => "Save as PDF",
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
