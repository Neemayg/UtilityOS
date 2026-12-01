import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

test("pdf.js engines are cached on first use, then PDF to images works offline", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const doc = await PDFDocument.create(); doc.addPage([100, 100]);
  const pdf = Buffer.from(await doc.save());
  const run = async () => {
    await page.goto("/pdf-to-images/");
    await page.getByLabel("Choose PDF file").setInputFiles([{ name: "x.pdf", mimeType: "application/pdf", buffer: pdf }]);
    await page.getByRole("button", { name: "Convert to images" }).click();
    await expect(page.getByRole("heading", { name: "Done" })).toBeVisible({ timeout: 20_000 });
  };
  await run(); // online: engines fetched and cached
  await context.setOffline(true);
  await run(); // offline: served from cache
  await context.setOffline(false);
});
