import type { Metadata } from "next";
import { OpenView } from "@/ui/OpenView";
export const metadata: Metadata = { title: "Open files" };
export default function Page() { return <OpenView />; }
