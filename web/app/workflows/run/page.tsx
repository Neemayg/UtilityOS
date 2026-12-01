import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkflowRunView } from "@/ui/workflows/WorkflowRunView";
export const metadata: Metadata = { title: "Run workflow" };
export default function Page() { return <Suspense fallback={null}><WorkflowRunView /></Suspense>; }
