import type { ToolManifest } from "@/core/registry/types";
export const editPdf: ToolManifest = {
  id: "pdf.edit", slug: "edit-pdf", name: "Edit PDF",
  description: "Add text, highlights, drawings, white-out and your signature.",
  category: "pdf", icon: "pen",
  keywords: ["annotate", "add text", "type on pdf", "highlight", "draw", "markup", "white out", "whiteout", "redact", "sign", "comment"],
  accepts: ["application/pdf"], multiple: false, minFiles: 1, workflowStep: false, produces: "application/pdf",
  actionLabel: () => "Save PDF",
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
export const signPdf: ToolManifest = {
  ...editPdf, id: "pdf.sign", slug: "sign-pdf", name: "Sign PDF", icon: "signature",
  description: "Draw or type your signature and place it on a PDF.",
  keywords: ["signature", "sign", "e-sign", "esign", "autograph", "initials"],
  loadUI: () => import("./ui").then((m) => m.signUi),
};
