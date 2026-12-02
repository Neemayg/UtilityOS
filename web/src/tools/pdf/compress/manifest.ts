import type { ToolManifest } from "@/core/registry/types";
export const compressPdf: ToolManifest = {
  id: "pdf.compress", slug: "compress-pdf", name: "Compress PDF",
  description: "Make PDFs smaller: about 25%, 50% or 75% smaller, keeping text sharp.",
  category: "pdf", icon: "minimize",
  keywords: ["shrink", "reduce size", "smaller", "optimize", "optimise", "email", "upload limit", "compress"],
  accepts: ["application/pdf"], multiple: true, minFiles: 1, workflowStep: true, produces: "application/pdf",
  actionLabel: (n) => (n > 1 ? `Compress ${n} PDFs` : "Compress PDF"),
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
