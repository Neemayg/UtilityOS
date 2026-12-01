import type { ToolManifest } from "@/core/registry/types";
export const unlockPdf: ToolManifest = {
  id: "pdf.unlock", slug: "unlock-pdf", name: "Unlock PDF",
  description: "Remove the password from a PDF you have the password for.",
  category: "pdf", icon: "unlock",
  keywords: ["remove password", "decrypt", "unlock", "unprotect", "password"],
  accepts: ["application/pdf"], multiple: true, minFiles: 1, workflowStep: true, produces: "application/pdf",
  actionLabel: (n) => (n > 1 ? `Unlock ${n} PDFs` : "Unlock PDF"),
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
