import type { ToolUI } from "@/core/registry/types";
import { OrganizePdf } from "./OrganizePdf";
import { DEFAULTS, type OrganizeOptions } from "./options";
export const ui: ToolUI<OrganizeOptions> = { defaults: DEFAULTS, Options: null, CustomPage: OrganizePdf };
