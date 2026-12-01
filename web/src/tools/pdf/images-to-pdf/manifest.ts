import type { ToolManifest } from "@/core/registry/types";

export const imagesToPdf: ToolManifest = {
  id: "pdf.images-to-pdf",
  slug: "images-to-pdf",
  name: "Images to PDF",
  description: "Turn photos and images into one PDF, one image per page.",
  category: "pdf",
  icon: "image",
  keywords: ["jpg to pdf", "png to pdf", "photo to pdf", "picture", "convert", "scan", "jpeg", "heic"],
  accepts: ["image/*"],
  multiple: true,
  minFiles: 1,
  workflowStep: true, produces: "application/pdf",
  actionLabel: (n) => (n === 1 ? "Convert to PDF" : `Convert ${n} images to PDF`),
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
