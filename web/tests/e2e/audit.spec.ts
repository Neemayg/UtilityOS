import { test, expect } from "@playwright/test";

const ROUTES = ["/", "/history/", "/settings/", "/privacy/", "/open/", "/workflows/", "/workflows/new/", "/workflows/run/?id=preset:merge-and-compress",
  "/merge-pdf/", "/compress-pdf/", "/organize-pdf/", "/split-pdf/", "/extract-pages/", "/rotate-pdf/", "/images-to-pdf/", "/pdf-to-images/",
  "/pdf-to-word/", "/word-to-pdf/", "/convert-image/", "/compress-image/", "/resize-image/",
  "/add-page-numbers/", "/watermark-pdf/", "/protect-pdf/", "/unlock-pdf/", "/edit-pdf/", "/sign-pdf/", "/fill-pdf-form/", "/ocr/", "/compress-video/", "/convert-video/", "/trim/", "/extract-audio/", "/convert-audio/", "/change-volume/"];

for (const scheme of ["light", "dark"] as const) {
  test(`no console errors or failed requests on any page (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    const problems: string[] = [];
    page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") problems.push(`${page.url()} console.${m.type()}: ${m.text()}`); });
    page.on("pageerror", (e) => problems.push(`${page.url()} pageerror: ${e.message}`));
    page.on("response", (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
    for (const r of ROUTES) {
      await page.goto(r);
      await expect(page.locator("main")).toBeVisible();
      await page.waitForTimeout(150);
    }
    expect(problems).toEqual([]);
  });
}

test("dropping a file outside the drop zone adds it instead of leaving the page", async ({ page }) => {
  await page.goto("/merge-pdf/");
  const dt = await page.evaluateHandle(() => { const d = new DataTransfer(); d.items.add(new File(["%PDF-1.4"], "x.pdf", { type: "application/pdf" })); return d; });
  await page.dispatchEvent("footer.tool-footer", "drop", { dataTransfer: dt });
  await expect(page.getByTestId("file-row")).toHaveCount(1);
  await expect(page).toHaveURL(/\/merge-pdf\/$/);
});

test("unknown address shows a friendly 404", async ({ page }) => {
  await page.goto("/does-not-exist/");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.getByRole("link", { name: "Go to all tools" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "What do you want to do?" })).toBeVisible();
});
