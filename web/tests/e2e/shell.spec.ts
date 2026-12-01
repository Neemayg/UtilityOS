import { test, expect } from "@playwright/test";

test("home renders, is noindex, and loads nothing off-origin", async ({ page, baseURL }) => {
  const offOrigin: string[] = [];
  page.on("request", (r) => {
    const url = r.url();
    if (!url.startsWith(baseURL!) && !url.startsWith("data:") && !url.startsWith("blob:")) offOrigin.push(url);
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "UtilityOS" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute("content", /connect-src 'self'/);
  expect(offOrigin).toEqual([]);
});
