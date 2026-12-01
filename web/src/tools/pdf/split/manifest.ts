import type { ToolManifest } from "@/core/registry/types";
export const splitPdf: ToolManifest = {
  id: "pdf.split", slug: "split-pdf", name: "Split PDF",
  description: "Break a PDF into separate files: every page, every few pages, or custom ranges.",
  category: "pdf", icon: "scissors",
  keywords: ["separate", "divide", "break", "cut", "pages", "split"],
  accepts: ["application/pdf"], multiple: false, minFiles: 1, workflowStep: true, produces: "application/pdf",
  actionLabel: () => "Split PDF",
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
