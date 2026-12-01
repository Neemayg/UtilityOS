"use client";
import type { ToolUI } from "@/core/registry/types";
import { FillForm } from "./FillForm";
import { DEFAULTS, type FillOptions } from "./process";
export const ui: ToolUI<FillOptions> = { defaults: DEFAULTS, Options: () => null, CustomPage: FillForm };
