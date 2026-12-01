/** One output page: which input file, which page (0-based), and extra rotation in degrees. */
export interface PageRef { file: number; page: number; rotate: number }
export interface OrganizeOptions { pages: PageRef[] }
export const DEFAULTS: OrganizeOptions = { pages: [] };
