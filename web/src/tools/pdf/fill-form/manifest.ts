import type { ToolManifest } from "@/core/registry/types";
export const fillForm: ToolManifest = {
  id: "pdf.fill-form", slug: "fill-pdf-form", name: "Fill PDF form",
  description: "Fill in a PDF's form fields, then save or flatten it.",
  category: "pdf", icon: "form",
  keywords: ["form", "fill", "fillable", "acroform", "application", "fill out", "fill in", "checkbox"],
  accepts: ["application/pdf"], multiple: false, minFiles: 1, workflowStep: false, produces: "application/pdf",
  actionLabel: () => "Save filled PDF",
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
