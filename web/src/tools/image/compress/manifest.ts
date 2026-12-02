import type { ToolManifest } from "@/core/registry/types";

export const compressImage: ToolManifest = {
  id: "image.compress",
  slug: "compress-image",
  name: "Compress images",
  description: "Make JPG, PNG and WebP images smaller: about 25%, 50% or 75% smaller.",
  category: "image",
  icon: "minimize",
  keywords: ["shrink", "reduce size", "smaller", "optimize", "optimise", "tinypng", "jpg", "png", "photo"],
  accepts: ["image/*"],
  multiple: true,
  minFiles: 1,
  workflowStep: true, produces: "image/*",
  actionLabel: (n) => (n === 1 ? "Compress image" : `Compress ${n} images`),
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
