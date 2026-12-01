import { test } from "@playwright/test";
test("home + workflows screenshots", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1400 });
  await page.goto("/");
  await page.screenshot({ path: "../.runner/screens/home-full.png", fullPage: true });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/workflows/");
  await page.getByTestId("workflow-card").first().waitFor();
  await page.screenshot({ path: "../.runner/screens/workflows.png" });
});
