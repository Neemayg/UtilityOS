import type { ToolManifest } from "@/core/registry/types";
export const pdfToWord: ToolManifest = {
  id: "convert.pdf-to-word", slug: "pdf-to-word", name: "PDF to Word",
  description: "Turn a PDF into an editable Word document. Best for text documents.",
  category: "convert", icon: "file-text",
  keywords: ["pdf to docx", "editable", "word", "docx", "convert", "doc"],
  accepts: ["application/pdf"], multiple: false, minFiles: 1, workflowStep: true, produces: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  actionLabel: () => "Convert to Word",
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
