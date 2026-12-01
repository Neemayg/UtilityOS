import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { browserImage, pdfBuffer, pdfFile } from "./helpers";

test("preset: two images become one compressed 2-page PDF", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Images to a compressed PDF/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Images to a compressed PDF" })).toBeVisible();
  await page.getByLabel("Choose image files").setInputFiles([
    { name: "p1.jpg", mimeType: "image/jpeg", buffer: await browserImage(page, 1200, 900, "image/jpeg") },
    { name: "p2.png", mimeType: "image/png", buffer: await browserImage(page, 900, 1200, "image/png") },
  ]);
  await page.getByRole("button", { name: "Run workflow" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible({ timeout: 20_000 });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect((await PDFDocument.load(await readFile((await dl.path())!))).getPageCount()).toBe(2);
});

test("build, save, run and delete a custom workflow (merge → rotate)", async ({ page }) => {
  await page.goto("/workflows/");
  await page.getByRole("link", { name: "New workflow" }).click();
  await page.getByRole("button", { name: "Save workflow" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Give the workflow a name.");
  await page.getByLabel("Name").fill("Merge sideways");
  await page.getByLabel("Add a step").selectOption({ label: "Merge PDFs" });
  await expect(page.getByTestId("workflow-step")).toHaveCount(1);
  // only tools that accept a PDF are offered next
  await expect(page.getByLabel("Add a step").locator("option", { hasText: "Resize images" })).toHaveCount(0);
  await page.getByLabel("Add a step").selectOption({ label: "Rotate PDF" });
  await page.getByRole("radio", { name: "90° left" }).click();
  await page.getByRole("button", { name: "Save workflow" }).click();
  await expect(page).toHaveURL(/\/workflows\/$/);
  const card = page.getByTestId("workflow-card").filter({ hasText: "Merge sideways" });
  await expect(card).toContainText("Merge PDFs");
  await card.getByRole("link", { name: "Use" }).click();
  await page.getByLabel("Choose PDF files").setInputFiles([pdfFile("a.pdf", await pdfBuffer(1)), pdfFile("b.pdf", await pdfBuffer(2))]);
  await page.getByRole("button", { name: "Run workflow" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  const d = await PDFDocument.load(await readFile((await dl.path())!));
  expect(d.getPageCount()).toBe(3);
  expect(d.getPages().map((p) => p.getRotation().angle)).toEqual([270, 270, 270]);
  await page.goto("/workflows/");
  await page.getByTestId("workflow-card").filter({ hasText: "Merge sideways" }).getByRole("button", { name: "Delete" }).click();
  await expect(page.getByTestId("workflow-card").filter({ hasText: "Merge sideways" })).toHaveCount(0);
});

test("unknown workflow id shows not found", async ({ page }) => {
  await page.goto("/workflows/run/?id=saved:999");
  await expect(page.getByRole("heading", { name: "Workflow not found" })).toBeVisible();
});
