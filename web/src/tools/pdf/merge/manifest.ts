import type { ToolManifest } from "@/core/registry/types";

export const mergePdf: ToolManifest = {
  id: "pdf.merge",
  slug: "merge-pdf",
  name: "Merge PDFs",
  description: "Combine several PDFs into one file, in the order you choose.",
  category: "pdf",
  icon: "combine",
  keywords: ["combine", "join", "append", "merge", "concatenate"],
  accepts: ["application/pdf"],
  multiple: true,
  minFiles: 2,
  workflowStep: true, produces: "application/pdf",
  actionLabel: (n) => (n < 2 ? "Merge PDFs" : `Merge ${n} PDFs`),
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
