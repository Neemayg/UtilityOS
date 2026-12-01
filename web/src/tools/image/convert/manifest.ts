import type { ToolManifest } from "@/core/registry/types";
export const convertImage: ToolManifest = {
  id: "image.convert", slug: "convert-image", name: "Convert images",
  description: "Change images between JPG, PNG and WebP (from AVIF, GIF, BMP and more).",
  category: "convert", icon: "file-type",
  keywords: ["png to jpg", "jpg to png", "webp to jpg", "webp to png", "avif", "format", "jpeg", "change format", "convert"],
  accepts: ["image/*"], multiple: true, minFiles: 1, workflowStep: true, produces: "image/*",
  actionLabel: (n) => (n > 1 ? `Convert ${n} images` : "Convert image"),
  loadUI: () => import("./ui").then((m) => m.ui),
  loadProcessor: () => import("./process").then((m) => m.processor),
};
