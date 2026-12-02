"use client";
import type { ToolUI } from "@/core/registry/types";
import { TrimMedia } from "./TrimMedia";
import { DEFAULTS, type TrimOptions } from "./process";
export const ui: ToolUI<TrimOptions> = { defaults: DEFAULTS, Options: () => null, CustomPage: TrimMedia };
