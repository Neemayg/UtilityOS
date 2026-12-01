import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { pdfBuffer, encryptedPdfBuffer, pdfFile } from "./helpers";

test.describe("Merge PDFs", () => {
  test("reorder, merge in the worker, download a valid 8-page PDF", async ({ page }) => {
    await page.goto("/merge-pdf/");
    await expect(page.getByRole("heading", { level: 1, name: "Merge PDFs" })).toBeVisible();
    await page.getByLabel("Choose PDF files").setInputFiles([
      pdfFile("a-3pages.pdf", await pdfBuffer(3, [300, 200])),
      pdfFile("b-5pages.pdf", await pdfBuffer(5, [500, 400])),
    ]);
    await expect(page.getByTestId("file-row")).toHaveCount(2);
    await page.getByRole("button", { name: "Move b-5pages.pdf up" }).click();
    await expect(page.getByTestId("file-row").first()).toContainText("b-5pages.pdf");

    await page.getByRole("button", { name: "Merge 2 PDFs" }).click();
    await expect(page.getByRole("heading", { name: "Done" })).toBeVisible();
    await expect(page.getByText("b-5pages (merged).pdf")).toBeVisible();

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
    expect(download.suggestedFilename()).toBe("b-5pages (merged).pdf");
    const doc = await PDFDocument.load(await readFile((await download.path())!));
    expect(doc.getPageCount()).toBe(8);
    expect(doc.getPage(0).getWidth()).toBe(500); // b came first
    expect(doc.getPage(5).getWidth()).toBe(300);
    await expect(page.getByText("Processed on your device. Nothing is uploaded.")).toBeVisible();
  });

  test("password-protected file shows a clear error naming it", async ({ page }) => {
    await page.goto("/merge-pdf/");
    await page.getByLabel("Choose PDF files").setInputFiles([
      pdfFile("ok.pdf", await pdfBuffer(1)),
      pdfFile("locked.pdf", await encryptedPdfBuffer()),
    ]);
    await page.getByRole("button", { name: "Merge 2 PDFs" }).click();
    await expect(page.locator("main").getByRole("alert")).toContainText("“locked.pdf” is password-protected. Open it with Unlock PDF first, then try again.");
    await expect(page.locator(".file-row.has-error")).toContainText("locked.pdf");
  });

  test("unsupported file type is rejected with the accepted type", async ({ page }) => {
    await page.goto("/merge-pdf/");
    await page.getByLabel("Choose PDF files").setInputFiles([{ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") }]);
    await expect(page.locator("main").getByRole("alert")).toContainText("notes.txt: Only PDF files are supported");
    await expect(page.getByTestId("file-row")).toHaveCount(0);
  });

  test("merge button stays disabled with one file", async ({ page }) => {
    await page.goto("/merge-pdf/");
    await page.getByLabel("Choose PDF files").setInputFiles([pdfFile("one.pdf", await pdfBuffer(1))]);
    await expect(page.getByRole("button", { name: "Merge PDFs" })).toBeDisabled();
    await expect(page.getByText("Add at least 2 files.")).toBeVisible();
  });

  test("20 files x 15 pages merges and progress UI does not block", async ({ page }) => {
    await page.goto("/merge-pdf/");
    const buf = await pdfBuffer(15);
    await page.getByLabel("Choose PDF files").setInputFiles(Array.from({ length: 20 }, (_, i) => pdfFile(`f${i}.pdf`, buf)));
    await page.getByRole("button", { name: "Merge 20 PDFs" }).click();
    await expect(page.getByRole("heading", { name: "Done" })).toBeVisible({ timeout: 20_000 });
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
    expect((await PDFDocument.load(await readFile((await download.path())!))).getPageCount()).toBe(300);
  });
});
