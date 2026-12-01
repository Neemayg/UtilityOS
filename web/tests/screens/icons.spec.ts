import { test } from "@playwright/test";
import { readFile } from "node:fs/promises";

// Renders public/icon.svg to the PNG sizes the web app manifest needs.
test("render icons", async ({ page }) => {
  const svg = await readFile("public/icon.svg", "utf8");
  for (const size of [16, 32, 48, 128]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: `../extension/src/icons/icon-${size}.png`, omitBackground: true });
  }
  for (const size of [192, 512, 180]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
    const name = size === 180 ? "apple-touch-icon.png" : `icon-${size}.png`;
    await page.screenshot({ path: `public/${name}`, omitBackground: true });
  }
});
