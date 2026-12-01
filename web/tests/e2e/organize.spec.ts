import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";

async function sized(widths: number[]): Promise<Buffer> {
  const d = await PDFDocument.create();
  widths.forEach((w) => d.addPage([w, 200]));
  return Buffer.from(await d.save());
}

test("thumbnails render; move, rotate, delete; save the new order", async ({ page }) => {
  await page.goto("/organize-pdf/");
  await page.getByLabel("Choose PDF files").setInputFiles([{ name: "doc.pdf", mimeType: "application/pdf", buffer: await sized([100, 200, 300]) }]);
  await expect(page.getByTestId("page-tile")).toHaveCount(3);
  await expect(page.locator(".page-thumb img")).toHaveCount(3, { timeout: 15_000 });
  await page.getByRole("button", { name: "Move Page 3 left" }).click();
  await page.getByRole("button", { name: "Move Page 2 left" }).click(); // order now 300,100,200
  await page.getByRole("button", { name: "Rotate Page 1" }).click();
  await page.getByRole("button", { name: "Delete Page 3" }).click(); // drop 200
  await page.getByRole("button", { name: "Save PDF (2 pages)" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible({ timeout: 15_000 });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(dl.suggestedFilename()).toBe("doc (organized).pdf");
  const d = await PDFDocument.load(await readFile((await dl.path())!));
  expect(d.getPages().map((p) => p.getWidth())).toEqual([300, 100]);
  expect(d.getPages().map((p) => p.getRotation().angle)).toEqual([90, 0]);
});

test("pages from two PDFs combine in one grid", async ({ page }) => {
  await page.goto("/organize-pdf/");
  await page.getByLabel("Choose PDF files").setInputFiles([
    { name: "a.pdf", mimeType: "application/pdf", buffer: await sized([100, 200]) },
    { name: "b.pdf", mimeType: "application/pdf", buffer: await sized([300]) },
  ]);
  await expect(page.getByTestId("page-tile")).toHaveCount(3);
  await page.getByRole("button", { name: "Save PDF (3 pages)" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect((await PDFDocument.load(await readFile((await dl.path())!))).getPageCount()).toBe(3);
});

test("a damaged PDF shows an error and no pages", async ({ page }) => {
  await page.goto("/organize-pdf/");
  await page.getByLabel("Choose PDF files").setInputFiles([{ name: "bad.pdf", mimeType: "application/pdf", buffer: Buffer.from("nope") }]);
  await expect(page.locator("main").getByRole("alert")).toContainText("“bad.pdf” couldn't be read.");
  await expect(page.getByTestId("page-tile")).toHaveCount(0);
});
