import "@/tools";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allTools, toolBySlug } from "@/core/registry/registry";
import { ToolPage } from "@/ui/ToolPage";

export const dynamicParams = false;

export function generateStaticParams() {
  return allTools().map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const tool = toolBySlug((await params).slug);
  return tool ? { title: tool.name, description: tool.description } : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!toolBySlug(slug)) notFound();
  return <ToolPage slug={slug} />;
}
