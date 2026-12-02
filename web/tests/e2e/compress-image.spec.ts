import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { browserImage } from "./helpers";

/** A noisy, high-quality JPEG/PNG (hard to compress, realistic photo-like size). */
async function noisy(page: import("@playwright/test").Page, w: number, h: number, type: "image/jpeg" | "image/png"): Promise<Buffer> {
  const arr = await page.evaluate(async ({ w, h, type }) => {
    const c = new OffscreenCanvas(w, h);
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const x = (i / 4) % w, y = Math.floor(i / 4 / w);
      img.data[i] = (x * 255) / w + Math.random() * 40; img.data[i + 1] = (y * 255) / h + Math.random() * 40; img.data[i + 2] = 128 + Math.random() * 40; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const bytes = new Uint8Array(await (await c.convertToBlob({ type, quality: 1 })).arrayBuffer());
    let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }, { w, h, type });
  return Buffer.from(arr, "base64");
}

async function dims(page: import("@playwright/test").Page, buf: Buffer, type: string) {
  return page.evaluate(async ({ b64, type }) => {
    const bin = atob(b64); const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bytes], { type }));
    return { w: bmp.width, h: bmp.height };
  }, { b64: buf.toString("base64"), type });
}

test("JPEG gets smaller, keeps its size and stays decodable", async ({ page }) => {
  await page.goto("/compress-image/");
  const input = await noisy(page, 1200, 800, "image/jpeg");
  await page.getByLabel("Choose image files").setInputFiles([{ name: "photo.jpg", mimeType: "image/jpeg", buffer: input }]);
  await page.getByRole("button", { name: "Compress image" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect(dl.suggestedFilename()).toBe("photo (compressed).jpg");
  const out = await readFile((await dl.path())!);
  expect(out.length).toBeLessThan(input.length * 0.8);
  expect(await dims(page, out, "image/jpeg")).toEqual({ w: 1200, h: 800 });
});

test("PNG is quantised smaller; maximum size shrinks it", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/compress-image/");
  const input = await noisy(page, 2400, 1200, "image/png");
  await page.getByLabel("Choose image files").setInputFiles([{ name: "screen.png", mimeType: "image/png", buffer: input }]);
  await page.getByLabel("Maximum size").selectOption("1280");
  await page.getByRole("button", { name: "Compress image" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible({ timeout: 20_000 });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  const out = await readFile((await dl.path())!);
  expect(out.length).toBeLessThan(input.length);
  expect(await dims(page, out, "image/png")).toEqual({ w: 1280, h: 640 });
});

test("an already-small image is kept, with a note", async ({ page }) => {
  await page.goto("/compress-image/");
  const tiny = await browserImage(page, 64, 64, "image/jpeg");
  await page.getByLabel("Choose image files").setInputFiles([{ name: "icon.jpg", mimeType: "image/jpeg", buffer: tiny }]);
  await page.getByRole("radio", { name: "Light" }).click();
  await page.getByRole("button", { name: "Compress image" }).click();
  // Tiny images either stay as they are or shrink a little — never grow, never error.
  await expect(page.getByText(/Already optimised — kept the original\.|→ .*% smaller/)).toBeVisible();
});

test("five images download as one ZIP", async ({ page }) => {
  await page.goto("/compress-image/");
  const img = await noisy(page, 300, 200, "image/jpeg");
  await page.getByLabel("Choose image files").setInputFiles(Array.from({ length: 5 }, (_, i) => ({ name: `p${i}.jpg`, mimeType: "image/jpeg", buffer: img })));
  await page.getByRole("button", { name: "Compress 5 images" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download ZIP" }).click()]);
  expect(dl.suggestedFilename()).toBe("UtilityOS (5 files).zip");
});
