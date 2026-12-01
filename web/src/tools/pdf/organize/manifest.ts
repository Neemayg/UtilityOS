import type { ToolManifest } from "@/core/registry/types";
export const organizePdf: ToolManifest = {
  id: "pdf.organize", slug: "organize-pdf", name: "Organize PDF",
  description: "See every page, then drag to reorder, rotate or delete — across one or more PDFs.",
  category: "pdf", icon: "layers",
  keywords: ["reorder", "rearrange", "sort pages", "move pages", "delete pages", "rotate pages", "page order", "organise"],
  accepts: ["application/pdf"], multiple: true, minFiles: 1, workflowStep: false, produces: "application/pdf",
  actionLabel: () => "Save PDF",
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
