// @vitest-environment node
import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { roundContent, optimizeStructure } from "./optimize";
import { makePdf } from "@/test/pdfFixtures";

const enc = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0)); // latin1, like PDF bytes
const dec = (b: Uint8Array) => new TextDecoder("latin1").decode(b);

describe("roundContent", () => {
  it("rounds coordinates by size, keeps integers and small scale factors precise", () => {
    expect(dec(roundContent(enc("8.390594 65.57597 825.1086 464.1237 re 0.3985 w 1.819251 0 0 1.81925 0 0 cm 0.0123456 Tc -.5 Ts 12 Tf")))).toBe(
      "8.391 65.58 825.11 464.12 re 0.3985 w 1.819251 0 0 1.81925 0 0 cm 0.01235 Tc -0.5 Ts 12 Tf");
  });
  it("keeps transformation matrices exact", () => {
    expect(dec(roundContent(enc("q 1.333333 0 0 -1.333333 12.3456 841.8898 cm 0.123456 0 0 0.123456 9.87654 3.21 Tm 12.3456 7.65432 m")))).toBe(
      "q 1.333333 0 0 -1.333333 12.3456 841.8898 cm 0.123456 0 0 0.123456 9.87654 3.21 Tm 12.35 7.654 m");
  });
  it("never touches strings, hex strings, names, comments or inline image data", () => {
    const src = "BT (Price 12.3456 \\) (x) 3.14159) Tj <3132332E34353637> Tj /F1.5 9.876543 Tf ET % 1.23456 note\nBI /W 2 /H 1 ID \x01\x9912.3456\x02 EI 4.44444 w";
    expect(dec(roundContent(enc(src)))).toBe(
      "BT (Price 12.3456 \\) (x) 3.14159) Tj <3132332E34353637> Tj /F1.5 9.877 Tf ET % 1.23456 note\nBI /W 2 /H 1 ID \x01\x9912.3456\x02 EI 4.444 w");
  });
});

describe("optimizeStructure", () => {
  it("merges duplicate streams and keeps the PDF valid", async () => {
    const doc = await PDFDocument.load(await makePdf("Dup", 3));
    const before = doc.context.enumerateIndirectObjects().length;
    const r = await optimizeStructure(doc, { stripTags: true });
    const again = await PDFDocument.load(await doc.save());
    expect(again.getPageCount()).toBe(3);
    expect(r.rounded).toBeGreaterThanOrEqual(3);
    expect(doc.context.enumerateIndirectObjects().length).toBeLessThanOrEqual(before);
  });
});
