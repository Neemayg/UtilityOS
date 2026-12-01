import { test } from "@playwright/test";
import { pdfBuffer, pdfFile } from "../e2e/helpers";

const OUT = "../.runner/screens";
for (const scheme of ["light", "dark"] as const) {
  test(`screens ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.screenshot({ path: `${OUT}/home-${scheme}.png` });
    await page.keyboard.press("Control+k");
    await page.getByPlaceholder("Search tools…").fill("merg");
    await page.screenshot({ path: `${OUT}/search-${scheme}.png` });
    await page.keyboard.press("Escape");
    await page.goto("/merge-pdf/");
    await page.screenshot({ path: `${OUT}/tool-empty-${scheme}.png` });
    await page.getByLabel("Choose PDF files").setInputFiles([pdfFile("Hadoop Unit 1 notes.pdf", await pdfBuffer(3)), pdfFile("Hadoop Unit 2 notes.pdf", await pdfBuffer(5)), pdfFile("Assignment.pdf", await pdfBuffer(2))]);
    await page.screenshot({ path: `${OUT}/tool-files-${scheme}.png` });
    await page.getByRole("button", { name: "Merge 3 PDFs" }).click();
    await page.getByRole("heading", { name: "Done" }).waitFor();
    await page.screenshot({ path: `${OUT}/tool-done-${scheme}.png` });
  });
}
