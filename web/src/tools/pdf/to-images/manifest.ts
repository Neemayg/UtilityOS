import type { ToolManifest } from "@/core/registry/types";
export const pdfToImages: ToolManifest = {
  id: "pdf.to-images", slug: "pdf-to-images", name: "PDF to images",
  description: "Save PDF pages as JPG or PNG images.",
  category: "convert", icon: "image",
  keywords: ["pdf to jpg", "pdf to png", "convert", "export pages", "picture", "screenshot"],
  accepts: ["application/pdf"], multiple: false, minFiles: 1, workflowStep: true, produces: "image/*",
  actionLabel: () => "Convert to images",
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
