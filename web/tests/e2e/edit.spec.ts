import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { pdfBuffer, pdfFile } from "./helpers";

async function openEditor(page: Page, path = "/edit-pdf/") {
  await page.goto(path);
  await page.getByLabel("Choose PDF files").setInputFiles([pdfFile("letter.pdf", await pdfBuffer(2))]);
  await expect(page.getByRole("img", { name: "Page 1" })).toBeVisible({ timeout: 15_000 });
  const box = (await page.getByTestId("editor-overlay").first().boundingBox())!;
  return (fx: number, fy: number) => ({ x: box.x + box.width * fx, y: box.y + box.height * fy });
}

test("add text, highlight, draw and white-out, undo, then save", async ({ page }) => {
  const at = await openEditor(page);
  await page.getByRole("button", { name: "Text", exact: true }).click();
  await page.mouse.click(at(0.15, 0.2).x, at(0.15, 0.2).y);
  await page.getByLabel("Text", { exact: true }).fill("Approved by Neemay");
  await page.mouse.click(at(0.9, 0.9).x, at(0.9, 0.9).y); // first click outside closes the text box
  await expect(page.locator("div.edit-text")).toHaveText("Approved by Neemay");
  await expect(page.getByText("1 change", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Highlight" }).click();
  await page.mouse.move(at(0.1, 0.4).x, at(0.1, 0.4).y); await page.mouse.down();
  await page.mouse.move(at(0.6, 0.43).x, at(0.6, 0.43).y, { steps: 5 }); await page.mouse.up();

  await page.getByRole("button", { name: "Draw" }).click();
  await page.mouse.move(at(0.2, 0.6).x, at(0.2, 0.6).y); await page.mouse.down();
  await page.mouse.move(at(0.4, 0.65).x, at(0.4, 0.65).y, { steps: 8 }); await page.mouse.up();

  await page.getByRole("button", { name: "White-out" }).click();
  await page.mouse.move(at(0.5, 0.7).x, at(0.5, 0.7).y); await page.mouse.down();
  await page.mouse.move(at(0.7, 0.75).x, at(0.7, 0.75).y, { steps: 3 }); await page.mouse.up();
  await expect(page.getByText("4 changes")).toBeVisible();

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("3 changes")).toBeVisible();

  await page.getByRole("button", { name: "Save PDF" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click({ timeout: 20_000 })]);
  expect(dl.suggestedFilename()).toBe("letter (edited).pdf");
  const doc = await PDFDocument.load(await readFile((await dl.path())!));
  expect(doc.getPageCount()).toBe(2);
});

test("select, move and delete an item with the keyboard", async ({ page }) => {
  const at = await openEditor(page);
  await page.getByRole("button", { name: "White-out" }).click();
  await page.mouse.move(at(0.2, 0.2).x, at(0.2, 0.2).y); await page.mouse.down();
  await page.mouse.move(at(0.4, 0.3).x, at(0.4, 0.3).y, { steps: 3 }); await page.mouse.up();
  await page.getByRole("button", { name: "Select", exact: true }).click();
  const item = page.locator(".edit-whiteout").first();
  const before = (await item.boundingBox())!;
  await page.mouse.move(at(0.3, 0.25).x, at(0.3, 0.25).y); await page.mouse.down();
  await page.mouse.move(at(0.5, 0.45).x, at(0.5, 0.45).y, { steps: 5 }); await page.mouse.up();
  const after = (await item.boundingBox())!;
  expect(after.x).toBeGreaterThan(before.x + 50);
  await page.keyboard.press("Delete");
  await expect(page.getByText("No changes yet")).toBeVisible();
});

test("sign: type a signature and place it", async ({ page }) => {
  const at = await openEditor(page, "/sign-pdf/");
  const dialog = page.getByRole("dialog", { name: "Create signature" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("radio", { name: "Type" }).click();
  await dialog.getByLabel("Type your name").fill("Neemay Gupta");
  await dialog.getByRole("button", { name: "Use signature" }).click();
  await expect(dialog).toBeHidden();
  const overlay = page.getByTestId("editor-overlay").first();
  const ob = (await overlay.boundingBox())!;
  await overlay.click({ position: { x: ob.width * 0.7, y: ob.height * 0.6 } });
  await expect(page.getByRole("img", { name: "Signature" })).toBeVisible();
  void at;
  await page.getByRole("button", { name: "Save PDF" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click({ timeout: 20_000 })]);
  const bytes = await readFile((await dl.path())!);
  expect(bytes.includes(Buffer.from("/Subtype /Image"))).toBe(true);
});

test("draw a signature on the pad", async ({ page }) => {
  await openEditor(page, "/sign-pdf/");
  const pad = page.getByLabel("Signature drawing area");
  const b = (await pad.boundingBox())!;
  await page.mouse.move(b.x + 40, b.y + b.height / 2); await page.mouse.down();
  await page.mouse.move(b.x + 200, b.y + 30, { steps: 10 }); await page.mouse.move(b.x + 320, b.y + b.height - 30, { steps: 10 }); await page.mouse.up();
  await page.getByRole("button", { name: "Use signature" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByText("Click where your signature should go.")).toBeVisible();
});
