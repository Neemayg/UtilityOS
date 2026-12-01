import type { Metadata } from "next";
import { WorkflowsView } from "@/ui/workflows/WorkflowsView";
export const metadata: Metadata = { title: "Workflows" };
export default function Page() { return <WorkflowsView />; }
