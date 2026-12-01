import { describe, it, expect } from "vitest";
import { zlibSync } from "fflate";
import { pngUnfilter, flateToRgba } from "./pixels";

describe("pngUnfilter", () => {
  it("reverses Sub and Up filters", () => {
    // 2 rows, 2 px, 1 colour: row0 Sub [10, +5] -> [10,15]; row1 Up [+1,+2] -> [11,17]
    const data = new Uint8Array([1, 10, 5, 2, 1, 2]);
    expect(Array.from(pngUnfilter(data, 2, 1, 8))).toEqual([10, 15, 11, 17]);
  });
  it("reverses Paeth", () => {
    const data = new Uint8Array([0, 1, 2, 4, 1, 1]);
    // row1 Paeth: x0: a=0,b=1,c=0 -> pred b=1 -> 2; x1: a=2,b=2,c=1 -> p=3 -> pa=1,pb=1,pc=2 -> a=2 -> 3
    expect(Array.from(pngUnfilter(data, 2, 1, 8))).toEqual([1, 2, 2, 3]);
  });
});

describe("flateToRgba", () => {
  it("expands grey and RGB to RGBA", () => {
    expect(Array.from(flateToRgba(zlibSync(new Uint8Array([7, 9])), 2, 1, 1, 1, 2))).toEqual([7, 7, 7, 255, 9, 9, 9, 255]);
    expect(Array.from(flateToRgba(zlibSync(new Uint8Array([1, 2, 3])), 1, 1, 3, 1, 1))).toEqual([1, 2, 3, 255]);
  });
  it("converts CMYK", () => {
    expect(Array.from(flateToRgba(zlibSync(new Uint8Array([0, 0, 0, 0])), 1, 1, 4, 1, 1))).toEqual([255, 255, 255, 255]);
    expect(Array.from(flateToRgba(zlibSync(new Uint8Array([0, 0, 0, 255])), 1, 1, 4, 1, 1))).toEqual([0, 0, 0, 255]);
  });
  it("rejects truncated data", () => {
    expect(() => flateToRgba(zlibSync(new Uint8Array([1])), 2, 2, 1, 1, 2)).toThrow();
  });
});
