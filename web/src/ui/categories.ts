import type { Category } from "@/core/registry/types";

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "pdf", label: "PDF" },
  { id: "image", label: "Image" },
  { id: "convert", label: "Convert" },
  { id: "media", label: "Audio & Video" },
  { id: "workflow", label: "Workflows" },
];
