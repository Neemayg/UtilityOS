import { describe, it, expect } from "vitest";
import { parseRanges, uniquePages } from "./ranges";

describe("parseRanges", () => {
  it("parses singles, ranges and open ends", () => {
    expect(parseRanges("1-3, 5, 8-", 10)).toEqual([[0, 1, 2], [4], [7, 8, 9]]);
    expect(parseRanges("-2", 5)).toEqual([[0, 1]]);
    expect(parseRanges(" 4 ", 4)).toEqual([[3]]);
  });
  it("keeps written order and dedupes when flattened", () => {
    expect(uniquePages(parseRanges("5, 1-2, 2", 5))).toEqual([4, 0, 1]);
  });
  it("explains mistakes", () => {
    expect(() => parseRanges("", 5)).toThrow("Enter the pages you want");
    expect(() => parseRanges("abc", 5)).toThrow("“abc” isn't a page or range");
    expect(() => parseRanges("0", 5)).toThrow("Page numbers start at 1.");
    expect(() => parseRanges("4-9", 5)).toThrow("This PDF has 5 pages; “4-9” goes past the end.");
    expect(() => parseRanges("5-2", 5)).toThrow("“5-2” is backwards. Write it as 2-5.");
    expect(() => parseRanges("-", 5)).toThrow("isn't a page or range");
  });
});
