import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.setTimeout(120_000);
const LEVELS = [["Light", 0.55, 0.85], ["Balanced", 0.3, 0.67], ["Strong", 0.12, 0.34]] as const;

/** A photo-like 3000×2000 JPEG (gradients + texture + noise) saved at high quality, ~2–4 MB. */
async function photo(page: Page): Promise<Buffer> {
  const b64 = await page.evaluate(async () => {
    const c = new OffscreenCanvas(3000, 2000), g = c.getContext("2d")!;
    const grd = g.createLinearGradient(0, 0, 3000, 2000); grd.addColorStop(0, "#2a6"); grd.addColorStop(0.5, "#fc6"); grd.addColorStop(1, "#36c");
    g.fillStyle = grd; g.fillRect(0, 0, 3000, 2000);
    for (let i = 0; i < 3000; i++) { g.fillStyle = `hsla(${i % 360},60%,50%,0.25)`; g.beginPath(); g.arc((i * 997) % 3000, (i * 613) % 2000, 10 + (i % 60), 0, 7); g.fill(); }
    const img = g.getImageData(0, 0, 3000, 2000);
    for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 40; img.data[i]! += n; img.data[i + 1]! += n; img.data[i + 2]! += n; }
    g.putImageData(img, 0, 0);
    const b = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: 0.95 })).arrayBuffer());
    let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s);
  });
  return Buffer.from(b64, "base64");
}

test("compress image lands in each level's size range", async ({ page }) => {
  await page.goto("/");
  const src = await photo(page);
  expect(src.length).toBeGreaterThan(1_500_000);
  for (const [label, lo, hi] of LEVELS) {
    await page.goto("/compress-image/");
    await page.locator('input[type="file"]').setInputFiles([{ name: "photo.jpg", mimeType: "image/jpeg", buffer: src }]);
    await page.getByRole("radio", { name: label }).click();
    await page.locator("main .action-bar button.btn-primary").click();
    const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click({ timeout: 60_000 })]);
    const ratio = (await readFile((await dl.path())!)).length / src.length;
    console.log(label, ratio.toFixed(2));
    expect(ratio, `${label} ratio`).toBeGreaterThan(lo);
    expect(ratio, `${label} ratio`).toBeLessThanOrEqual(hi);
  }
});
