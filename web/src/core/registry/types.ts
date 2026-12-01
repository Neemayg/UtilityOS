import type { ComponentType } from "react";

export type Category = "pdf" | "image" | "convert" | "media" | "workflow";

export interface OutputFile {
  name: string;
  type: string;
  data: Blob;
  /** Optional message shown with this result, e.g. "Already optimised — kept the original." */
  note?: string;
}

export interface JobContext {
  progress(fraction: number, label?: string): void;
  signal: AbortSignal;
}

/** UI half of a tool: loaded on the page. */
export interface ToolUI<O = unknown> {
  defaults: O;
  Options: ComponentType<{ value: O; onChange(o: O): void; files: File[] }> | null;
  /** Tools that need the DOM (e.g. print-based conversion) can replace the standard flow with their own page body. */
  CustomPage?: ComponentType<{ manifest: ToolManifest }>;
}

/** Processing half of a tool: loaded inside the Web Worker, no React/DOM. */
export interface ToolProcessor<O = unknown> {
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
  /** MIME type this tool outputs (used to chain workflow steps). */
  produces?: string;
  /** Internal tools (e.g. the workflow runner) are not listed on the home page or in search. */
  hidden?: boolean;
  minFiles: number;
  actionLabel(count: number): string;
  loadUI(): Promise<ToolUI<any>>;
  loadProcessor(): Promise<ToolProcessor<any>>;
}

/** Error shown to the user as-is; `file` names the input that caused it. */
export class ToolError extends Error {
  constructor(message: string, public readonly file?: string) {
    super(message);
    this.name = "ToolError";
  }
}
