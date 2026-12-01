import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { pdfBuffer, pdfFile } from "./helpers";

test("protect with a password, then unlock (wrong password first)", async ({ page }) => {
  await page.goto("/protect-pdf/");
  await page.getByLabel("Choose PDF files").setInputFiles([pdfFile("secret.pdf", await pdfBuffer(3))]);
  await page.getByLabel("Password", { exact: true }).fill("open sesame");
  await page.getByLabel("Repeat password").fill("open sesame");
  await page.getByRole("button", { name: "Protect PDF" }).click();
  await expect(page.getByText("AES-256 encrypted")).toBeVisible({ timeout: 20_000 });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(dl.suggestedFilename()).toBe("secret (protected).pdf");
  const locked = await readFile((await dl.path())!);
  await expect(PDFDocument.load(locked)).rejects.toThrow(/encrypt/i);

  await page.goto("/unlock-pdf/");
  await page.getByLabel("Choose PDF files").setInputFiles([{ name: "secret (protected).pdf", mimeType: "application/pdf", buffer: locked }]);
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Unlock PDF" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("isn't correct");
  await page.getByLabel("Password").fill("open sesame");
  await page.getByRole("button", { name: "Unlock PDF" }).click();
  const [dl2] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect((await PDFDocument.load(await readFile((await dl2.path())!))).getPageCount()).toBe(3);
});

test("mismatched passwords are explained before running", async ({ page }) => {
  await page.goto("/protect-pdf/");
  await page.getByLabel("Choose PDF files").setInputFiles([pdfFile("a.pdf", await pdfBuffer(1))]);
  await page.getByLabel("Password", { exact: true }).fill("abcd");
  await page.getByLabel("Repeat password").fill("abce");
  await expect(page.getByRole("status").filter({ hasText: "don't match" })).toBeVisible();
});
