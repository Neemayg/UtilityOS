import { describe, it, expect } from "vitest";
import { TARGETS, targetBytes, firstFitting } from "./targets";
import { plan } from "@/tools/media/compress-video/process";

describe("compression targets", () => {
  it("match Neemay's ranges for a 3 MB file", () => {
    const mb = 3_000_000;
    expect(targetBytes(mb, "low")).toBeGreaterThanOrEqual(2_000_000); expect(targetBytes(mb, "low")).toBeLessThanOrEqual(2_500_000);
    expect(targetBytes(mb, "balanced")).toBeGreaterThanOrEqual(1_000_000); expect(targetBytes(mb, "balanced")).toBeLessThanOrEqual(2_000_000);
    expect(targetBytes(mb, "strong")).toBeGreaterThanOrEqual(500_000); expect(targetBytes(mb, "strong")).toBeLessThanOrEqual(1_000_000);
    expect(targetBytes(2_000_000, "strong")).toBeGreaterThanOrEqual(500_000);
    expect(TARGETS.low.aim).toBeGreaterThan(TARGETS.balanced.aim);
  });
  it("firstFitting finds the gentlest step that fits, or the last step", async () => {
    const sizes = [100, 90, 80, 70, 60, 50];
    expect(await firstFitting(sizes.length, async (i) => sizes[i]! <= 75)).toEqual({ index: 3, fit: true });
    expect(await firstFitting(sizes.length, async (i) => sizes[i]! <= 10)).toEqual({ index: 5, fit: false });
    expect(await firstFitting(sizes.length, async () => true)).toEqual({ index: 0, fit: true });
  });
});

describe("video compression plan", () => {
  it("bitrate lands on the target size", () => {
    const p = plan(30_000_000, 60, 1920, 1080, true, { level: "balanced", maxHeight: 0 });
    const bytes = ((p.video + p.audio) * 60) / 8;
    expect(bytes / 30_000_000).toBeGreaterThan(0.45); expect(bytes / 30_000_000).toBeLessThan(0.52);
  });
  it("lowers resolution only when the bitrate is too thin", () => {
    expect(plan(200_000_000, 60, 1920, 1080, true, { level: "low", maxHeight: 0 }).maxHeight).toBeUndefined();
    expect(plan(10_000_000, 120, 1920, 1080, true, { level: "strong", maxHeight: 0 }).maxHeight).toBeLessThan(1080);
    expect(plan(10_000_000, 120, 1080, 1920, true, { level: "strong", maxHeight: 0 }).maxHeight).toBeLessThan(1080); // portrait
    expect(plan(200_000_000, 60, 1920, 1080, true, { level: "low", maxHeight: 720 }).maxHeight).toBe(720);
  });
});
