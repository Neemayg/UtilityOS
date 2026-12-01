import type { ToolManifest } from "@/core/registry/types";
export const resizeImage: ToolManifest = {
  id: "image.resize", slug: "resize-image", name: "Resize images",
  description: "Change image dimensions by percentage or exact pixels.",
  category: "image", icon: "minimize",
  keywords: ["scale", "dimensions", "pixels", "smaller", "bigger", "width", "height", "resize"],
  accepts: ["image/*"], multiple: true, minFiles: 1, workflowStep: true, produces: "image/*",
  actionLabel: (n) => (n > 1 ? `Resize ${n} images` : "Resize image"),
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
