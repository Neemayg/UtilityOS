import type { ToolManifest } from "@/core/registry/types";
export const pageNumbers: ToolManifest = {
  id: "pdf.page-numbers", slug: "add-page-numbers", name: "Add page numbers",
  description: "Number the pages of a PDF, with your choice of position and style.",
  category: "pdf", icon: "hash",
  keywords: ["page numbers", "numbering", "paginate", "footer", "number pages"],
  accepts: ["application/pdf"], multiple: true, minFiles: 1, workflowStep: true, produces: "application/pdf",
  actionLabel: (n) => (n > 1 ? `Number ${n} PDFs` : "Add page numbers"),
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
