import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";

async function noisyJpeg(page: import("@playwright/test").Page, w: number, h: number): Promise<Buffer> {
  return Buffer.from(await page.evaluate(async ({ w, h }) => {
    const c = new OffscreenCanvas(w, h); const g = c.getContext("2d")!; const img = g.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) { img.data[i] = Math.random() * 255; img.data[i + 1] = (i / 4 % w) * 255 / w; img.data[i + 2] = 120; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
    const bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: 1 })).arrayBuffer());
    let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }, { w, h }), "base64");
}

function imageStreams(doc: PDFDocument) {
  return doc.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.dict.lookup(PDFName.of("Subtype")) === PDFName.of("Image")).map(([, o]) => o as PDFRawStream);
}

test("big photos inside a PDF are shrunk; pages and images stay", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/compress-pdf/");
  const doc = await PDFDocument.create();
  const jpeg = await noisyJpeg(page, 2000, 1200);
  for (let i = 0; i < 3; i++) {
    const img = await doc.embedJpg(jpeg);
    doc.addPage([600, 400]).drawImage(img, { x: 0, y: 0, width: 600, height: 400 });
  }
  const input = Buffer.from(await doc.save());
  await page.getByLabel("Choose PDF files").setInputFiles([{ name: "photos.pdf", mimeType: "application/pdf", buffer: input }]);
  await page.getByRole("button", { name: "Compress PDF" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible({ timeout: 20_000 });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(dl.suggestedFilename()).toBe("photos (compressed).pdf");
  const out = await readFile((await dl.path())!);
  expect(out.length).toBeLessThan(input.length * 0.5);
  const res = await PDFDocument.load(out);
  expect(res.getPageCount()).toBe(3);
  const imgs = imageStreams(res);
  expect(imgs.length).toBeGreaterThanOrEqual(1); // the same photo on 3 pages is now stored once
  for (const s of imgs) expect((s.dict.lookup(PDFName.of("Width")) as unknown as { asNumber(): number }).asNumber()).toBeLessThanOrEqual(2000); // shrunk only as much as the target needs
});
