import { test, expect } from "@playwright/test";
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from "docx";

async function makeDocx(): Promise<Buffer> {
  const doc = new Document({ sections: [{ children: [
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Lab Report")] }),
    new Paragraph({ children: [new TextRun("The experiment measured packet loss.")] }),
  ] }] });
  return Packer.toBuffer(doc);
}

test("renders a .docx preview and opens the print dialog to save as PDF", async ({ page }) => {
  await page.goto("/word-to-pdf/");
  await page.getByLabel("Choose Word file").setInputFiles([{ name: "report.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: await makeDocx() }]);
  const preview = page.frameLocator('iframe[title="Document preview"]');
  await expect(preview.getByText("Lab Report")).toBeVisible({ timeout: 15_000 });
  await expect(preview.getByText("The experiment measured packet loss.")).toBeVisible();
  await page.evaluate(() => {
    const f = document.querySelector<HTMLIFrameElement>('iframe[title="Document preview"]')!;
    (f.contentWindow as unknown as { print(): void }).print = () => { (window as unknown as { __printed: string }).__printed = f.contentDocument!.title; };
  });
  await page.getByRole("button", { name: "Save as PDF" }).click();
  expect(await page.evaluate(() => (window as unknown as { __printed?: string }).__printed)).toBe("report (converted)");
});

test("a non-docx file is rejected; a broken docx shows an error", async ({ page }) => {
  await page.goto("/word-to-pdf/");
  await page.getByLabel("Choose Word file").setInputFiles([{ name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF") }]);
  await expect(page.locator("main").getByRole("alert")).toContainText("Only Word files are supported");
  await page.getByLabel("Choose Word file").setInputFiles([{ name: "broken.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from("not a zip") }]);
  await expect(page.locator("main").getByRole("alert")).toContainText("“broken.docx” couldn't be opened.");
});
