import type { ToolManifest } from "@/core/registry/types";
export const extractPages: ToolManifest = {
  id: "pdf.extract", slug: "extract-pages", name: "Extract or remove pages",
  description: "Keep only the pages you need, or delete the ones you don't.",
  category: "pdf", icon: "layers",
  keywords: ["delete pages", "remove pages", "select pages", "keep pages", "extract"],
  accepts: ["application/pdf"], multiple: false, minFiles: 1, workflowStep: true, produces: "application/pdf",
  actionLabel: () => "Create PDF",
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
