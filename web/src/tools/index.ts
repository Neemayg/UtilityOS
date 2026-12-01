// Every tool registers here. Adding a tool = one import + one line. Nothing else changes.
import { registerTool, allTools } from "@/core/registry/registry";
import { mergePdf } from "./pdf/merge/manifest";

const TOOLS = [mergePdf];

// Guard against double registration when this module is evaluated more than once (HMR, worker + page).
if (allTools().length === 0) TOOLS.forEach(registerTool);
