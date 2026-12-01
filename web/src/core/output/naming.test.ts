import { describe, it, expect } from "vitest";
import { outputName } from "./naming";

describe("outputName", () => {
  it("adds the action before the extension", () => {
    expect(outputName("report.pdf", "compressed")).toBe("report (compressed).pdf");
  });
  it("avoids taken names", () => {
    const taken = new Set(["report (compressed).pdf", "report (compressed 2).pdf"]);
    expect(outputName("report.pdf", "compressed", undefined, taken)).toBe("report (compressed 3).pdf");
  });
  it("replaces the extension when given", () => {
    expect(outputName("photo.HEIC", "converted", "jpg")).toBe("photo (converted).jpg");
  });
  it("handles names without an extension", () => {
    expect(outputName("notes", "merged")).toBe("notes (merged)");
  });
  it("keeps dots in the base name", () => {
    expect(outputName("v1.2 final.pdf", "merged")).toBe("v1.2 final (merged).pdf");
  });
  it("treats a leading-dot name as having no extension", () => {
    expect(outputName(".hidden", "merged")).toBe(".hidden (merged)");
  });
});
