import type { Workflow } from "./types";

export const PRESETS: Workflow[] = [
  {
    id: "preset:images-to-compressed-pdf", preset: true,
    name: "Images to a compressed PDF",
    description: "Photos or scans → one PDF → compressed, ready to email or upload.",
    steps: [
      { toolId: "pdf.images-to-pdf", options: { pageSize: "a4", orientation: "auto", margin: "small" } },
      { toolId: "pdf.compress", options: { level: "balanced" } },
    ],
  },
  {
    id: "preset:merge-and-compress", preset: true,
    name: "Merge and compress PDFs",
    description: "Several PDFs → one file → compressed.",
    steps: [
      { toolId: "pdf.merge", options: {} },
      { toolId: "pdf.compress", options: { level: "balanced" } },
    ],
  },
  {
    id: "preset:shrink-photos", preset: true,
    name: "Shrink photos for upload",
    description: "Resize to at most 2000 px, compress, and remove location data.",
    steps: [
      { toolId: "image.resize", options: { mode: "size", percent: 50, width: 2000, height: 2000, keepAspect: true } },
      { toolId: "image.compress", options: { level: "balanced", maxDimension: 0, format: "same" } },
    ],
  },
  {
    id: "preset:compress-pdfs", preset: true,
    name: "Compress all PDFs",
    description: "Compress a batch of PDFs in one go (strong).",
    steps: [{ toolId: "pdf.compress", options: { level: "strong" } }],
  },
];
