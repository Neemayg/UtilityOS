import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { browserImage, withExifOrientation } from "./helpers";

test("JPEG (EXIF-rotated), PNG and WebP become a 3-page A4 PDF with upright pages", async ({ page }) => {
  await page.goto("/images-to-pdf/");
  const wideJpeg = await browserImage(page, 400, 200, "image/jpeg");
  const rotated = withExifOrientation(wideJpeg, 6); // stored wide, displayed tall
  const png = await browserImage(page, 400, 200, "image/png");
  const webp = await browserImage(page, 200, 400, "image/webp");
  await page.getByLabel("Choose image files").setInputFiles([
    { name: "phone-photo.jpg", mimeType: "image/jpeg", buffer: rotated },
    { name: "chart.png", mimeType: "image/png", buffer: png },
    { name: "poster.webp", mimeType: "image/webp", buffer: webp },
  ]);
  await expect(page.getByTestId("file-row")).toHaveCount(3);
  await page.getByRole("button", { name: "Convert 3 images to PDF" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(dl.suggestedFilename()).toBe("Images (PDF).pdf");
  const doc = await PDFDocument.load(await readFile((await dl.path())!));
  const sizes = doc.getPages().map((p) => [Math.round(p.getWidth()), Math.round(p.getHeight())]);
  expect(sizes).toEqual([[595, 842], [842, 595], [595, 842]]); // rotated photo → portrait, wide PNG → landscape, tall WebP → portrait
});

test("Fit page size uses each image's own size", async ({ page }) => {
  await page.goto("/images-to-pdf/");
  const png = await browserImage(page, 800, 600, "image/png");
  await page.getByLabel("Choose image files").setInputFiles([{ name: "screen.png", mimeType: "image/png", buffer: png }]);
  await page.getByRole("radio", { name: "Fit" }).click();
  await page.getByRole("radio", { name: "None" }).click();
  await page.getByRole("button", { name: "Convert to PDF" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  const doc = await PDFDocument.load(await readFile((await dl.path())!));
  expect(doc.getPage(0).getSize()).toEqual({ width: 600, height: 450 });
});

test("a PDF dropped on Images to PDF is rejected", async ({ page }) => {
  await page.goto("/images-to-pdf/");
  await page.getByLabel("Choose image files").setInputFiles([{ name: "doc.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") }]);
  await expect(page.locator("main").getByRole("alert")).toContainText("doc.pdf: Only image files are supported");
});
