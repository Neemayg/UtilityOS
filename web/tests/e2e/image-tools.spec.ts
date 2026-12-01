import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { browserImage } from "./helpers";

async function info(page: Page, buf: Buffer) {
  return page.evaluate(async (b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bytes]));
    return { w: bmp.width, h: bmp.height, sig: Array.from(bytes.slice(0, 4)) };
  }, buf.toString("base64"));
}

test("convert PNG to JPG and WebP to PNG (real formats, same size)", async ({ page }) => {
  await page.goto("/convert-image/");
  const png = await browserImage(page, 320, 200, "image/png");
  await page.getByLabel("Choose image files").setInputFiles([{ name: "logo.png", mimeType: "image/png", buffer: png }]);
  await page.getByRole("button", { name: "Convert image" }).click();
  await expect(page.getByText("Transparent areas became white")).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(dl.suggestedFilename()).toBe("logo (converted).jpg");
  const jpg = await info(page, await readFile((await dl.path())!));
  expect(jpg.sig.slice(0, 3)).toEqual([0xff, 0xd8, 0xff]);
  expect([jpg.w, jpg.h]).toEqual([320, 200]);

  await page.getByRole("button", { name: "Start over" }).click();
  const webp = await browserImage(page, 64, 48, "image/webp");
  await page.getByLabel("Choose image files").setInputFiles([{ name: "pic.webp", mimeType: "image/webp", buffer: webp }]);
  await page.getByRole("radio", { name: "PNG" }).click();
  await page.getByRole("button", { name: "Convert image" }).click();
  const [dl2] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(dl2.suggestedFilename()).toBe("pic (converted).png");
  expect((await info(page, await readFile((await dl2.path())!))).sig).toEqual([0x89, 0x50, 0x4e, 0x47]);
});

test("resize by percentage and to a box keeping proportions", async ({ page }) => {
  await page.goto("/resize-image/");
  const jpg = await browserImage(page, 800, 600, "image/jpeg");
  await page.getByLabel("Choose image files").setInputFiles([{ name: "photo.jpg", mimeType: "image/jpeg", buffer: jpg }]);
  await page.getByRole("spinbutton", { name: "Percentage" }).fill("25");
  await page.getByRole("button", { name: "Resize image" }).click();
  await expect(page.getByText("200 × 150 px")).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(dl.suggestedFilename()).toBe("photo (resized).jpg");
  expect(await info(page, await readFile((await dl.path())!))).toMatchObject({ w: 200, h: 150 });

  await page.getByRole("button", { name: "Start over" }).click();
  await page.getByLabel("Choose image files").setInputFiles([{ name: "photo.jpg", mimeType: "image/jpeg", buffer: jpg }]);
  await page.getByRole("radio", { name: "Size in pixels" }).click();
  await page.getByRole("spinbutton", { name: "Width" }).fill("400");
  await page.getByRole("spinbutton", { name: "Height" }).fill("400");
  await page.getByRole("button", { name: "Resize image" }).click();
  await expect(page.getByText("400 × 300 px")).toBeVisible();
});

test("resize with empty size shows a clear error", async ({ page }) => {
  await page.goto("/resize-image/");
  await page.getByLabel("Choose image files").setInputFiles([{ name: "p.jpg", mimeType: "image/jpeg", buffer: await browserImage(page, 50, 50, "image/jpeg") }]);
  await page.getByRole("radio", { name: "Size in pixels" }).click();
  await page.getByRole("spinbutton", { name: "Width" }).fill("0");
  await page.getByRole("spinbutton", { name: "Height" }).fill("0");
  await page.getByRole("button", { name: "Resize image" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Enter a width or a height.");
});
