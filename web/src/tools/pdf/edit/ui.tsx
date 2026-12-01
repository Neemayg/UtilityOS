"use client";
import type { ToolManifest, ToolUI } from "@/core/registry/types";
import { EditPdf } from "./EditPdf";
import { DEFAULTS, type EditOptions } from "./types";

const None = () => null;
export const ui: ToolUI<EditOptions> = { defaults: DEFAULTS, Options: None, CustomPage: EditPdf };
export const signUi: ToolUI<EditOptions> = {
  defaults: DEFAULTS, Options: None,
  CustomPage: ({ manifest }: { manifest: ToolManifest }) => <EditPdf manifest={manifest} initialTool="sign" />,
};
