import { describe, it, expect } from "vitest";
import { toLines, toBlocks, bodySize, type TextRun } from "./layout";

const run = (str: string, x: number, y: number, size = 11, width = str.length * size * 0.5): TextRun => ({ str, x, y, size, width });

describe("toLines", () => {
  it("groups runs on the same baseline and orders top to bottom, left to right", () => {
    const lines = toLines([run("world", 60, 700), run("Hello", 20, 700.5), run("Next line", 20, 686)]);
    expect(lines.map((l) => l.text)).toEqual(["Hello world", "Next line"]);
  });
  it("does not add a space between touching runs", () => {
    expect(toLines([run("Uti", 20, 700, 11, 16.5), run("lity", 36.5, 700)])[0]!.text).toBe("Utility");
  });
});

describe("toBlocks", () => {
  const doc = [
    run("Chapter 1", 20, 760, 24),
    run("Introduction", 20, 730, 15),
    run("This is a paragraph that wraps onto", 20, 710), run("the next line of the page.", 20, 696),
    run("A second para-", 20, 670), run("graph starts here.", 20, 656),
    run("• first point", 30, 630), run("• second point", 30, 616),
  ];
  const lines = toLines(doc);
  const blocks = toBlocks(lines, bodySize(lines));
  it("detects headings, paragraphs, hyphenation and bullets", () => {
    expect(blocks).toEqual([
      { kind: "h1", text: "Chapter 1" },
      { kind: "h2", text: "Introduction" },
      { kind: "p", text: "This is a paragraph that wraps onto the next line of the page." },
      { kind: "p", text: "A second paragraph starts here." },
      { kind: "bullet", text: "first point" },
      { kind: "bullet", text: "second point" },
    ]);
  });
  it("body size is the most common size by characters", () => {
    expect(bodySize(lines)).toBe(11);
  });
});
