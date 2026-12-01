import type { ToolManifest } from "@/core/registry/types";
export const rotatePdf: ToolManifest = {
  id: "pdf.rotate", slug: "rotate-pdf", name: "Rotate PDF",
  description: "Turn all pages, or just some, the right way up.",
  category: "pdf", icon: "rotate",
  keywords: ["turn", "orientation", "sideways", "upside down", "rotate"],
  accepts: ["application/pdf"], multiple: true, minFiles: 1, workflowStep: true, produces: "application/pdf",
  actionLabel: (n) => (n > 1 ? `Rotate ${n} PDFs` : "Rotate PDF"),
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
