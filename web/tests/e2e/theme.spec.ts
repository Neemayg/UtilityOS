import { test, expect } from "@playwright/test";

test("header switch toggles dark mode, remembers it, and stays in sync with Settings", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/settings/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark"); // applied before paint
  await expect(page.getByRole("radio", { name: "Dark" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.getByRole("radio", { name: "Light" })).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});
