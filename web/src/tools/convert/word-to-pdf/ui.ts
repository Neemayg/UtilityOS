import type { ToolUI } from "@/core/registry/types";
import { WordToPdf } from "./WordToPdf";
export const ui: ToolUI<Record<string, never>> = { defaults: {}, Options: null, CustomPage: WordToPdf };
