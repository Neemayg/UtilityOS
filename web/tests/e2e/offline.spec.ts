import { test, expect } from "@playwright/test";
import { pdfBuffer, pdfFile } from "./helpers";

test("home and Merge PDFs work offline after the first visit", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); // now controlled by the service worker
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/merge-pdf/");
  await page.getByLabel("Choose PDF files").setInputFiles([pdfFile("a.pdf", await pdfBuffer(2)), pdfFile("b.pdf", await pdfBuffer(3))]);
  await page.getByRole("button", { name: "Merge 2 PDFs" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible();
  await context.setOffline(false);
});

test("web app manifest declares install + file handling", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const m = await res.json();
  expect(m.display).toBe("standalone");
  expect(m.file_handlers[0].accept["application/pdf"]).toEqual([".pdf"]);
  expect((await request.get("/icon-512.png")).ok()).toBe(true);
});
