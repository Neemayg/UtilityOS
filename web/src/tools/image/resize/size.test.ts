import { describe, it, expect } from "vitest";
import { targetSize, validate, DEFAULTS } from "./size";

describe("targetSize", () => {
  it("percent", () => expect(targetSize(4000, 3000, { ...DEFAULTS, percent: 25 })).toEqual({ width: 1000, height: 750 }));
  it("fit inside box keeping aspect", () => {
    expect(targetSize(4000, 3000, { ...DEFAULTS, mode: "size", width: 1920, height: 1080 })).toEqual({ width: 1440, height: 1080 });
  });
  it("only width given keeps aspect", () => {
    expect(targetSize(4000, 3000, { ...DEFAULTS, mode: "size", width: 800, height: 0 })).toEqual({ width: 800, height: 600 });
  });
  it("exact size when aspect is not kept; can upscale", () => {
    expect(targetSize(100, 100, { ...DEFAULTS, mode: "size", width: 300, height: 120, keepAspect: false })).toEqual({ width: 300, height: 120 });
  });
  it("never goes below 1 px or above the canvas limit", () => {
    expect(targetSize(10, 10, { ...DEFAULTS, percent: 1 })).toEqual({ width: 1, height: 1 });
    expect(targetSize(10000, 10000, { ...DEFAULTS, percent: 1000 }).width).toBe(16384);
  });
});

describe("validate", () => {
  it("explains bad input", () => {
    expect(validate({ ...DEFAULTS, percent: 0 })).toMatch(/percentage/);
    expect(validate({ ...DEFAULTS, mode: "size", width: 0, height: 0 })).toBe("Enter a width or a height.");
    expect(validate(DEFAULTS)).toBeNull();
  });
});
