import { describe, it, expect, beforeEach } from "vitest";
import { registerTool, toolsAccepting, toolBySlug, __resetRegistry } from "./registry";
import { searchTools } from "./search";
import type { ToolManifest } from "./types";

function tool(p: Partial<ToolManifest> & Pick<ToolManifest, "id" | "slug" | "name">): ToolManifest {
  return {
    description: "", category: "pdf", icon: "file", keywords: [], accepts: ["application/pdf"],
    multiple: false, workflowStep: false, minFiles: 1, actionLabel: () => "Run",
    loadUI: async () => ({ defaults: {}, Options: null }),
    loadProcessor: async () => ({ run: async () => [] }),
    ...p,
  };
}

const merge = tool({ id: "pdf.merge", slug: "merge-pdf", name: "Merge PDFs", description: "Combine PDFs into one file.", keywords: ["combine", "join", "append", "merge"], multiple: true });
const compress = tool({ id: "pdf.compress", slug: "compress-pdf", name: "Compress PDF", description: "Make a PDF smaller.", keywords: ["shrink", "reduce size"] });
const imgCompress = tool({ id: "image.compress", slug: "compress-image", name: "Compress image", category: "image", description: "Make images smaller.", keywords: ["shrink"], accepts: ["image/*"], multiple: true });

describe("registry", () => {
  beforeEach(() => {
    __resetRegistry();
    [merge, compress, imgCompress].forEach(registerTool);
  });

  it("rejects duplicate ids and slugs", () => {
    expect(() => registerTool({ ...merge })).toThrow(/Duplicate tool id/);
    expect(() => registerTool({ ...merge, id: "other" })).toThrow(/Duplicate tool slug/);
  });

  it("finds tools by slug", () => {
    expect(toolBySlug("merge-pdf")?.id).toBe("pdf.merge");
    expect(toolBySlug("nope")).toBeUndefined();
  });

  it("toolsAccepting: multiple files only offers multi-file tools", () => {
    const pdf = { type: "application/pdf" };
    expect(toolsAccepting([pdf, pdf]).map((t) => t.id)).toEqual(["pdf.merge"]);
    expect(toolsAccepting([pdf]).map((t) => t.id).sort()).toEqual(["pdf.compress", "pdf.merge"]);
  });

  it("toolsAccepting: wildcard MIME and mixed types", () => {
    expect(toolsAccepting([{ type: "image/png" }, { type: "image/jpeg" }]).map((t) => t.id)).toEqual(["image.compress"]);
    expect(toolsAccepting([{ type: "image/png" }, { type: "application/pdf" }])).toEqual([]);
    expect(toolsAccepting([])).toEqual([]);
  });
});

describe("search", () => {
  beforeEach(() => {
    __resetRegistry();
    [merge, compress, imgCompress].forEach(registerTool);
  });

  it("keyword synonym ranks Merge first", () => {
    expect(searchTools("combine")[0]?.id).toBe("pdf.merge");
  });

  it("tolerates a typo", () => {
    expect(searchTools("mrge pdf").slice(0, 3).map((t) => t.id)).toContain("pdf.merge");
  });

  it("every token must match", () => {
    expect(searchTools("compress image").map((t) => t.id)[0]).toBe("image.compress");
    expect(searchTools("compress zebra")).toEqual([]);
  });

  it("empty query returns nothing", () => {
    expect(searchTools("   ")).toEqual([]);
  });
});
