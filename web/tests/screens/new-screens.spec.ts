import { test } from "@playwright/test";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

test("organize grid screenshot", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  const d = await PDFDocument.create(); const f = await d.embedFont(StandardFonts.HelveticaBold);
  const colors = [rgb(0.2, 0.5, 0.9), rgb(0.9, 0.4, 0.3), rgb(0.3, 0.7, 0.4), rgb(0.6, 0.4, 0.8), rgb(0.95, 0.7, 0.2), rgb(0.4, 0.4, 0.45)];
  colors.forEach((c, i) => { const p = d.addPage([420, 595]); p.drawRectangle({ x: 40, y: 380, width: 340, height: 160, color: c }); p.drawText(`Chapter ${i + 1}`, { x: 50, y: 330, size: 28, font: f }); for (let l = 0; l < 10; l++) p.drawRectangle({ x: 50, y: 290 - l * 22, width: 320 - (l % 3) * 40, height: 8, color: rgb(0.85, 0.85, 0.87) }); });
  await page.goto("/organize-pdf/");
  await page.getByLabel("Choose PDF files").setInputFiles([{ name: "Notes.pdf", mimeType: "application/pdf", buffer: Buffer.from(await d.save()) }]);
  await page.locator(".page-thumb img").nth(5).waitFor();
  await page.getByRole("button", { name: "Rotate Page 2" }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: "../.runner/screens/organize.png" });
});
