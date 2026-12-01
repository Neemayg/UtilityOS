import { test, expect } from "@playwright/test";
import { pdfBuffer, pdfFile } from "./helpers";

test("history records a merge (names and sizes) and can be cleared", async ({ page }) => {
  await page.goto("/merge-pdf/");
  await page.getByLabel("Choose PDF files").setInputFiles([pdfFile("x.pdf", await pdfBuffer(1)), pdfFile("y.pdf", await pdfBuffer(2))]);
  await page.getByRole("button", { name: "Merge 2 PDFs" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible();
  await page.getByRole("link", { name: "History" }).click();
  await expect(page.getByTestId("history-row")).toHaveCount(1);
  await expect(page.getByTestId("history-row")).toContainText("Merge PDFs");
  await expect(page.getByTestId("history-row")).toContainText("x.pdf, y.pdf → x (merged).pdf");
  await page.getByRole("button", { name: "Clear history" }).click();
  await expect(page.getByText("Nothing yet.")).toBeVisible();
});

test("dark theme persists across reload; clear all data resets it", async ({ page }) => {
  await page.goto("/settings/");
  await page.getByRole("radio", { name: "Dark" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Clear…" }).click();
  await page.getByRole("button", { name: "Clear everything" }).click();
  await expect(page.getByRole("status")).toContainText("All UtilityOS data on this browser was cleared.");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
});

test("favourites are cleared by clear all data", async ({ page }) => {
  await page.goto("/merge-pdf/");
  await page.getByRole("button", { name: "Add to favourites" }).click();
  await expect(page.getByRole("button", { name: "Remove from favourites" })).toBeVisible(); // saved
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Favourites" })).toBeVisible();
  await page.goto("/settings/");
  await page.getByRole("button", { name: "Clear…" }).click();
  await page.getByRole("button", { name: "Clear everything" }).click();
  await expect(page.getByRole("status")).toContainText("cleared");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Favourites" })).toHaveCount(0);
});

test("privacy page explains local processing", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByText("Your files never leave your device.")).toBeVisible();
});
