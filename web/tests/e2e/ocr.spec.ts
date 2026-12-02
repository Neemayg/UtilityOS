import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument, StandardFonts } from "pdf-lib";

test.setTimeout(120_000);

/** Reads the text a PDF viewer would find (what makes it "searchable"). */
async function pdfText(bytes: Buffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false }).promise;
  let out = "";
  for (let p = 1; p <= doc.numPages; p++) {
    const tc = await (await doc.getPage(p)).getTextContent();
    out += tc.items.map((i) => ("str" in i ? i.str : "")).join(" ") + "\n";
  }
  await doc.cleanup();
  return out.replace(/\s+/g, " ");
}

async function textPdf(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.TimesRoman);
  const page = doc.addPage([595, 842]);
  page.drawText("The quick brown fox", { x: 60, y: 700, size: 36, font });
  page.drawText("jumps over the lazy dog", { x: 60, y: 640, size: 36, font });
  return Buffer.from(await doc.save());
}

test("recognise text into a .txt file (pages with text not skipped)", async ({ page }) => {
  await page.goto("/ocr/");
  await page.locator('input[type="file"]').setInputFiles([{ name: "scan.pdf", mimeType: "application/pdf", buffer: await textPdf() }]);
  await page.getByRole("radio", { name: "Text file" }).click();
  await page.getByLabel("Skip pages that already have text").uncheck();
  await page.getByRole("button", { name: "Recognize text" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click({ timeout: 90_000 })]);
  expect(dl.suggestedFilename()).toBe("scan (text).txt");
  const text = (await readFile((await dl.path())!, "utf8")).toLowerCase();
  expect(text).toContain("quick brown fox");
  expect(text).toContain("lazy dog");
});

test("make a searchable PDF from an image", async ({ page }) => {
  await page.goto("/ocr/");
  const png = await page.evaluate(async () => {
    const c = new OffscreenCanvas(1400, 500); const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, 1400, 500); g.fillStyle = "#111"; g.font = "64px Georgia, serif";
    g.fillText("Invoice number 4471", 60, 160); g.fillText("Total due: 1,250 rupees", 60, 300);
    const b = await c.convertToBlob({ type: "image/png" }); const r = new FileReader();
    return await new Promise<string>((res) => { r.onload = () => res((r.result as string).split(",")[1]!); r.readAsDataURL(b); });
  });
  await page.locator('input[type="file"]').setInputFiles([{ name: "photo.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") }]);
  await page.getByRole("button", { name: "Recognize text" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click({ timeout: 90_000 })]);
  expect(dl.suggestedFilename()).toBe("photo (searchable).pdf");
  const bytes = await readFile((await dl.path())!);
  expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
  const text = (await pdfText(bytes)).toLowerCase();
  expect(text).toContain("invoice number");
  expect(text).toContain("total due");
});
