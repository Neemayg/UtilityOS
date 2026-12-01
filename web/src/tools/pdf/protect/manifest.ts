import type { ToolManifest } from "@/core/registry/types";
export const protectPdf: ToolManifest = {
  id: "pdf.protect", slug: "protect-pdf", name: "Protect PDF",
  description: "Lock a PDF with a password (AES-256).",
  category: "pdf", icon: "lock",
  keywords: ["password", "encrypt", "lock", "secure", "protect"],
  accepts: ["application/pdf"], multiple: true, minFiles: 1, workflowStep: true, produces: "application/pdf",
  actionLabel: (n) => (n > 1 ? `Protect ${n} PDFs` : "Protect PDF"),
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
