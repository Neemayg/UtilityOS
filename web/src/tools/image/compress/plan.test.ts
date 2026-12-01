import { describe, it, expect } from "vitest";
import { chooseEncoder, fitWithin, DEFAULTS } from "./plan";

describe("chooseEncoder", () => {
  it("keeps JPEG/WebP/PNG formats by default", () => {
    expect(chooseEncoder("image/jpeg", DEFAULTS)).toEqual({ type: "image/jpeg", ext: "jpg", quality: 0.72 });
    expect(chooseEncoder("image/webp", DEFAULTS)).toMatchObject({ type: "image/webp" });
    expect(chooseEncoder("image/png", { ...DEFAULTS, level: "strong" })).toEqual({ type: "image/png", ext: "png", colors: 64 });
  });
  it("formats browsers can't encode become JPEG (photos) or PNG (graphics)", () => {
    expect(chooseEncoder("image/avif", DEFAULTS).type).toBe("image/jpeg");
    expect(chooseEncoder("image/gif", DEFAULTS).type).toBe("image/png");
  });
  it("explicit output format wins", () => {
    expect(chooseEncoder("image/png", { ...DEFAULTS, format: "webp", level: "low" })).toEqual({ type: "image/webp", ext: "webp", quality: 0.85 });
  });
});

describe("fitWithin", () => {
  it("never upscales and keeps aspect", () => {
    expect(fitWithin(800, 600, 1920)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(4000, 3000, 1920)).toEqual({ width: 1920, height: 1440 });
    expect(fitWithin(1000, 5000, 1000)).toEqual({ width: 200, height: 1000 });
    expect(fitWithin(4000, 3000, 0)).toEqual({ width: 4000, height: 3000 });
  });
});
