import { test, expect } from "@playwright/test";

test.describe("Home and search", () => {
  test("Ctrl/⌘K search finds Merge by synonym and opens it", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Control+k");
    await page.getByPlaceholder("Search tools…").fill("combine");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/merge-pdf\/$/);
  });

  test("home search field navigates on Enter", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("searchbox", { name: "Search tools" }).fill("merge");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/merge-pdf\/$/);
  });

  test("category tiles and favourites", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "PDF" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Favourites" })).toHaveCount(0);
    await page.getByRole("link", { name: /Merge PDFs/ }).click();
    await page.getByRole("button", { name: "Add to favourites" }).click();
    await expect(page.getByRole("button", { name: "Remove from favourites" })).toBeVisible();
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Favourites" })).toBeVisible();
  });

  test("dropping PDFs on home suggests Merge and carries the files over", async ({ page }) => {
    await page.goto("/");
    const dt = await page.evaluateHandle(() => {
      const d = new DataTransfer();
      d.items.add(new File(["%PDF-1.4"], "a.pdf", { type: "application/pdf" }));
      d.items.add(new File(["%PDF-1.4"], "b.pdf", { type: "application/pdf" }));
      return d;
    });
    await page.dispatchEvent("main.home", "drop", { dataTransfer: dt });
    await expect(page.getByRole("dialog", { name: "Choose a tool" })).toContainText("What do you want to do with 2 files?");
    await page.getByRole("button", { name: /Merge PDFs/ }).click();
    await expect(page).toHaveURL(/\/merge-pdf\/$/);
    await expect(page.getByTestId("file-row")).toHaveCount(2);
  });
});
