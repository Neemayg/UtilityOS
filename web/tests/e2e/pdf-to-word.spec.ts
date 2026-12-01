import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { unzipSync, strFromU8 } from "fflate";

test("text PDF becomes an editable .docx with headings and paragraphs", async ({ page }) => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const p = doc.addPage([595, 842]);
  p.drawText("Computer Networks", { x: 72, y: 760, size: 26, font });
  p.drawText("The transport layer provides end-to-end communication", { x: 72, y: 720, size: 11, font });
  p.drawText("between processes on different hosts.", { x: 72, y: 706, size: 11, font });
  await page.goto("/pdf-to-word/");
  await page.getByLabel("Choose PDF file").setInputFiles([{ name: "cn.pdf", mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) }]);
  await page.getByRole("button", { name: "Convert to Word" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible({ timeout: 20_000 });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(dl.suggestedFilename()).toBe("cn (converted).docx");
  const xml = strFromU8(unzipSync(new Uint8Array(await readFile((await dl.path())!)))["word/document.xml"]!);
  expect(xml).toContain("Computer Networks");
  expect(xml).toContain("The transport layer provides end-to-end communication between processes on different hosts.");
  expect(xml).toContain('w:val="Heading1"');
});
