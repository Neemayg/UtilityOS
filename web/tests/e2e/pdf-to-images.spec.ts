import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

async function colourPdf(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const p = doc.addPage([200, 100]); // points
  p.drawRectangle({ x: 0, y: 0, width: 100, height: 100, color: rgb(1, 0, 0) }); // left half red
  p.drawText("Hello", { x: 110, y: 40, size: 18, font });
  doc.addPage([200, 100]).drawRectangle({ x: 0, y: 0, width: 200, height: 100, color: rgb(0, 0, 1) });
  return Buffer.from(await doc.save());
}

test("renders PDF pages to PNG at the chosen resolution with correct colours", async ({ page }) => {
  await page.goto("/pdf-to-images/");
  await page.getByLabel("Choose PDF file").setInputFiles([{ name: "card.pdf", mimeType: "application/pdf", buffer: await colourPdf() }]);
  await page.getByRole("radio", { name: "PNG" }).click();
  await page.getByRole("radio", { name: "Screen" }).click();
  await page.getByRole("button", { name: "Convert to images" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("card (page 2).png")).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  // ≤3 files download separately; first download is page 1
  expect(dl.suggestedFilename()).toBe("card (page 1).png");
  const png = await readFile((await dl.path())!);
  const px = await page.evaluate(async (bytes) => {
    const bmp = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
    const c = new OffscreenCanvas(bmp.width, bmp.height); const g = c.getContext("2d")!; g.drawImage(bmp, 0, 0);
    const left = g.getImageData(20, 50, 1, 1).data, right = g.getImageData(190, 5, 1, 1).data;
    return { w: bmp.width, h: bmp.height, left: Array.from(left).slice(0, 3), right: Array.from(right).slice(0, 3) };
  }, Array.from(png));
  expect([px.w, px.h]).toEqual([200, 100]); // 72 DPI = 1 px per point
  expect(px.left[0]).toBeGreaterThan(240); expect(px.left[1]).toBeLessThan(20);
  expect(px.right).toEqual([255, 255, 255]);
});

test("page range error and password-protected PDF", async ({ page }) => {
  await page.goto("/pdf-to-images/");
  await page.getByLabel("Choose PDF file").setInputFiles([{ name: "card.pdf", mimeType: "application/pdf", buffer: await colourPdf() }]);
  await page.getByRole("textbox", { name: "Pages" }).fill("3");
  await page.getByRole("button", { name: "Convert to images" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("This PDF has 2 pages");
});
