import type { Metadata } from "next";
import { WorkflowBuilder } from "@/ui/workflows/WorkflowBuilder";
export const metadata: Metadata = { title: "New workflow" };
export default function Page() { return <WorkflowBuilder />; }
