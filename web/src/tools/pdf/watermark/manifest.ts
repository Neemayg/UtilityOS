import type { ToolManifest } from "@/core/registry/types";
export const watermarkPdf: ToolManifest = {
  id: "pdf.watermark", slug: "watermark-pdf", name: "Watermark PDF",
  description: "Stamp text like CONFIDENTIAL or DRAFT across every page.",
  category: "pdf", icon: "droplet",
  keywords: ["stamp", "confidential", "draft", "watermark", "overlay text"],
  accepts: ["application/pdf"], multiple: true, minFiles: 1, workflowStep: true, produces: "application/pdf",
  actionLabel: (n) => (n > 1 ? `Watermark ${n} PDFs` : "Add watermark"),
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
