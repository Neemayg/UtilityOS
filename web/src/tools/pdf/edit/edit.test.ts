// @vitest-environment node
import { describe, it, expect } from "vitest";
import { PDFDocument, degrees } from "pdf-lib";
import { processor } from "./process";
import { displayBox, toPdf } from "../_shared/geometry";
import { makePdf, file } from "@/test/pdfFixtures";
import { pageContents, hex } from "@/test/pdfText";

const ctx = { progress: () => {}, signal: new AbortController().signal };
// 1×1 red PNG
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

describe("geometry", () => {
  it("maps the displayed top-left corner for every rotation, with a crop box offset", async () => {
    const d = await PDFDocument.create();
    const p = d.addPage([600, 800]);
    p.setCropBox(10, 20, 500, 700);
    for (const [rot, expected] of [[0, [10, 720]], [90, [10, 20]], [180, [510, 20]], [270, [510, 720]]] as const) {
      p.setRotation(degrees(rot));
      const b = displayBox(p);
      expect(toPdf(b, 0, 0)).toEqual(expected);
      expect([b.dw, b.dh]).toEqual(rot % 180 ? [700, 500] : [500, 700]);
    }
  });
});

describe("edit pdf", () => {
  it("applies text, highlight, white-out, ink and an image", async () => {
    const [out] = await processor.run([file(await makePdf("A", 2), "form.pdf")], {
      edits: [
        { kind: "text", page: 0, x: 0.1, y: 0.1, text: "Hello there\nSecond line", size: 0.02, color: "blue" },
        { kind: "highlight", page: 0, x: 0.1, y: 0.3, w: 0.5, h: 0.03, color: "yellow" },
        { kind: "whiteout", page: 1, x: 0.2, y: 0.2, w: 0.2, h: 0.1 },
        { kind: "ink", page: 1, points: [[0.1, 0.5], [0.2, 0.55], [0.3, 0.5]], width: 0.004, color: "black" },
        { kind: "image", page: 1, x: 0.6, y: 0.8, w: 0.25, h: 0.05, png: PNG },
      ],
    }, ctx);
    expect(out!.name).toBe("form (edited).pdf");
    const bytes = await out!.data.arrayBuffer();
    const [p1 = "", p2 = ""] = await pageContents(bytes);
    expect(p1).toContain(hex("Hello there"));
    expect(p1).toContain(hex("Second line"));
    expect(p1).toMatch(/\/GS-?\d+ gs/); // highlight opacity/multiply graphics state
    expect(p2).toMatch(/1 1 1 rg[\s\S]*\nf\n/); // white-out: a filled white path
    expect(p2).toMatch(/ Do\b/); // signature image
    expect(p2.match(/\nS\n/g)?.length).toBe(1); // one stroked path per ink stroke
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);
  });
  it("text on a rotated page is drawn rotated to stay upright", async () => {
    const d = await PDFDocument.load(await makePdf("R", 1)); d.getPage(0).setRotation(degrees(90));
    const [out] = await processor.run([file(await d.save(), "r.pdf")], { edits: [{ kind: "text", page: 0, x: 0.1, y: 0.1, text: "Up", size: 0.03, color: "black" }] }, ctx);
    const [c = ""] = await pageContents(await out!.data.arrayBuffer());
    expect(c).toContain(hex("Up"));
    const tm = c.match(/([^\n]+) Tm\n<5570> Tj/)![1]!;
    const [a, b, cc, dd] = tm.split(" ").map(Number);
    expect([Math.round(a!), Math.round(b!), Math.round(cc!), Math.round(dd!)]).toEqual([0, 1, -1, 0]); // 90° text matrix
  });
  it("explains empty edits, missing pages and unsupported characters", async () => {
    const f = file(await makePdf("A", 1), "a.pdf");
    await expect(processor.run([f], { edits: [] }, ctx)).rejects.toMatchObject({ message: "Make at least one change first." });
    await expect(processor.run([f], { edits: [{ kind: "whiteout", page: 4, x: 0, y: 0, w: 0.1, h: 0.1 }] }, ctx)).rejects.toMatchObject({ message: "Page 5 doesn't exist in this PDF." });
    await expect(processor.run([f], { edits: [{ kind: "text", page: 0, x: 0, y: 0, text: "😀", size: 0.02, color: "black" }] }, ctx)).rejects.toThrow(/aren't supported yet/);
  });
});
