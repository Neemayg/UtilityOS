import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { pdfBuffer, pdfFile } from "./helpers";

test("split every page downloads a ZIP; a range typo shows a clear error", async ({ page }) => {
  await page.goto("/split-pdf/");
  await page.getByLabel("Choose PDF file").setInputFiles([pdfFile("ch.pdf", await pdfBuffer(5))]);
  await page.getByRole("radio", { name: "Custom ranges" }).click();
  await page.getByLabel("Ranges").fill("4-9");
  await page.getByRole("button", { name: "Split PDF" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("This PDF has 5 pages; “4-9” goes past the end.");
  await page.getByRole("radio", { name: "Every page" }).click();
  await page.getByRole("button", { name: "Split PDF" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download ZIP" }).click()]);
  expect(dl.suggestedFilename()).toBe("UtilityOS (5 files).zip");
});

test("remove pages 1-2 leaves 3 pages", async ({ page }) => {
  await page.goto("/extract-pages/");
  await page.getByLabel("Choose PDF file").setInputFiles([pdfFile("doc.pdf", await pdfBuffer(5))]);
  await page.getByRole("textbox", { name: "Pages" }).fill("1-2");
  await page.getByRole("radio", { name: "Remove" }).click();
  await page.getByRole("button", { name: "Create PDF" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(dl.suggestedFilename()).toBe("doc (pages removed).pdf");
  expect((await PDFDocument.load(await readFile((await dl.path())!))).getPageCount()).toBe(3);
});

test("rotate 180 sets every page's rotation", async ({ page }) => {
  await page.goto("/rotate-pdf/");
  await page.getByLabel("Choose PDF files").setInputFiles([pdfFile("scan.pdf", await pdfBuffer(2))]);
  await page.getByRole("radio", { name: "180°" }).click();
  await page.getByRole("button", { name: "Rotate PDF" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  const doc = await PDFDocument.load(await readFile((await dl.path())!));
  expect(doc.getPages().map((p) => p.getRotation().angle)).toEqual([180, 180]);
});
