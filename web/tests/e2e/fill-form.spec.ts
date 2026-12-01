import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { makeFormPdf } from "../../src/test/pdfFixtures";
import { pdfBuffer, pdfFile } from "./helpers";

test("fill a form and download it", async ({ page }) => {
  await page.goto("/fill-pdf-form/");
  await page.getByLabel("Choose PDF files").setInputFiles([{ name: "application.pdf", mimeType: "application/pdf", buffer: Buffer.from(await makeFormPdf()) }]);
  await expect(page.getByText("5 fields in")).toBeVisible();
  await page.getByLabel("First name").fill("Neemay");
  await page.getByLabel("Agree Terms").check();
  await page.getByLabel("Country").selectOption("Peru");
  await page.getByRole("button", { name: "Save filled PDF" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click({ timeout: 20_000 })]);
  expect(dl.suggestedFilename()).toBe("application (filled).pdf");
  const form = (await PDFDocument.load(await readFile((await dl.path())!))).getForm();
  expect(form.getTextField("applicant.first_name").getText()).toBe("Neemay");
  expect(form.getCheckBox("agreeTerms").isChecked()).toBe(true);
  expect(form.getDropdown("country").getSelected()).toEqual(["Peru"]);
});

test("a PDF without fields offers Edit PDF", async ({ page }) => {
  await page.goto("/fill-pdf-form/");
  await page.getByLabel("Choose PDF files").setInputFiles([pdfFile("plain.pdf", await pdfBuffer(1))]);
  await page.getByRole("button", { name: "Open in Edit PDF" }).click();
  await expect(page).toHaveURL(/\/edit-pdf\/$/);
  await expect(page.getByRole("img", { name: "Page 1" })).toBeVisible({ timeout: 15_000 });
});

test("'Continue with' hands files to a tool with its own page (Organize)", async ({ page }) => {
  await page.goto("/rotate-pdf/");
  await page.getByLabel("Choose PDF files").setInputFiles([pdfFile("doc.pdf", await pdfBuffer(3))]);
  await page.getByRole("button", { name: /Rotate/ }).last().click();
  await expect(page.getByRole("button", { name: "Download" })).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Use in another tool" }).click();
  await page.getByRole("dialog", { name: "Choose a tool" }).getByRole("button", { name: /Organize PDF/ }).click();
  await expect(page.getByTestId("page-tile")).toHaveCount(3, { timeout: 15_000 });
});
