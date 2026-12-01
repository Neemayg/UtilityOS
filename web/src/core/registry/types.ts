import type { ComponentType } from "react";

export type Category = "pdf" | "image" | "convert" | "media" | "workflow";

export interface OutputFile {
  name: string;
  type: string;
  data: Blob;
}

export interface JobContext {
  progress(fraction: number, label?: string): void;
  signal: AbortSignal;
}

export interface ToolModule<O = unknown> {
  defaults: O;
  Options: ComponentType<{ value: O; onChange(o: O): void; files: File[] }>;
  run(files: File[], options: O, ctx: JobContext): Promise<OutputFile[]>;
}

export interface ToolManifest {
  id: string; // "pdf.merge"
  slug: string; // "merge-pdf" -> /merge-pdf
  name: string;
  description: string;
  category: Category;
  icon: string; // lucide icon name
  keywords: string[];
  accepts: string[]; // MIME types, "image/*" allowed
  multiple: boolean;
  workflowStep: boolean;
  actionLabel(count: number): string;
  load(): Promise<ToolModule<any>>;
}

/** Error shown to the user as-is; `file` names the input that caused it. */
export class ToolError extends Error {
  constructor(message: string, public readonly file?: string) {
    super(message);
    this.name = "ToolError";
  }
}
