import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { pdfBuffer, pdfFile, browserImage } from "../e2e/helpers";

const TOOLS = ["merge-pdf", "compress-pdf", "organize-pdf", "split-pdf", "extract-pages", "rotate-pdf", "images-to-pdf", "pdf-to-images", "pdf-to-word", "word-to-pdf", "convert-image", "compress-image", "resize-image", "edit-pdf", "sign-pdf", "fill-pdf-form", "add-page-numbers", "watermark-pdf", "protect-pdf", "unlock-pdf", "ocr", "compress-video", "convert-video", "trim", "extract-audio", "convert-audio", "change-volume"];

test("workflows page lists the ready-made workflows", async ({ page }) => {
  await page.goto("/workflows/");
  await expect(page.getByTestId("workflow-card")).toHaveCount(4);
});

test("security headers on the live site", async ({ request }) => {
  const res = await request.get("/");
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("connect-src 'self'");
  expect(h["x-robots-tag"]).toBe("noindex");
  expect(h["referrer-policy"]).toBe("no-referrer");
});

for (const slug of TOOLS) {
  test(`tool page loads: ${slug}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const offOrigin: string[] = [];
    page.on("request", (r) => { const u = new URL(r.url()); if (!["utilityos-alpha.vercel.app"].includes(u.hostname) && !r.url().startsWith("blob:") && !r.url().startsWith("data:")) offOrigin.push(r.url()); });
    await page.goto(`/${slug}/`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveCount(1);
    await expect(page.getByText("Processed on your device. Nothing is uploaded.")).toBeVisible();
    expect(errors).toEqual([]);
    expect(offOrigin).toEqual([]);
  });
}

test("live merge, then compress image, then offline reload", async ({ page, context }) => {
  test.setTimeout(90_000);
  await page.goto("/merge-pdf/");
  await page.getByLabel("Choose PDF files").setInputFiles([pdfFile("a.pdf", await pdfBuffer(2)), pdfFile("b.pdf", await pdfBuffer(3))]);
  await page.getByRole("button", { name: "Merge 2 PDFs" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click()]);
  expect((await PDFDocument.load(await readFile((await dl.path())!))).getPageCount()).toBe(5);

  await page.goto("/compress-image/");
  await page.getByLabel("Choose image files").setInputFiles([{ name: "p.jpg", mimeType: "image/jpeg", buffer: await browserImage(page, 600, 400, "image/jpeg") }]);
  await page.getByRole("button", { name: "Compress image" }).click();
  await expect(page.getByRole("heading", { name: "Done" })).toBeVisible();

  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.goto("/pdf-to-images/");
  await expect(page.getByRole("heading", { level: 1, name: "PDF to images" })).toBeVisible();
  await context.setOffline(false);
});

test("live OCR: engine and English model load from the site, text is recognised", async ({ page }) => {
  test.setTimeout(120_000);
  const doc = await PDFDocument.create();
  const font = await doc.embedFont((await import("pdf-lib")).StandardFonts.TimesRoman);
  doc.addPage([595, 842]).drawText("Privacy first utilities", { x: 60, y: 700, size: 40, font });
  await page.goto("/ocr/");
  await page.locator('input[type="file"]').setInputFiles([{ name: "s.pdf", mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) }]);
  await page.getByRole("radio", { name: "Text file" }).click();
  await page.getByLabel("Skip pages that already have text").uncheck();
  await page.getByRole("button", { name: "Recognize text" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click({ timeout: 100_000 })]);
  expect((await readFile((await dl.path())!, "utf8")).toLowerCase()).toContain("privacy first");
});

test("live: extract MP3 from a browser-recorded video (MP3 encoder loads from the site)", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  const b64 = await page.evaluate(async () => {
    const c = document.createElement("canvas"); c.width = 160; c.height = 120; c.getContext("2d")!.fillRect(0, 0, 160, 120);
    const ac = new AudioContext(); const o = ac.createOscillator(); const d = ac.createMediaStreamDestination(); o.connect(d); o.start();
    const rec = new MediaRecorder(new MediaStream([...c.captureStream(15).getVideoTracks(), ...d.stream.getAudioTracks()]), { mimeType: "video/webm" });
    const ch: Blob[] = []; rec.ondataavailable = (e) => ch.push(e.data); rec.start(200);
    await new Promise((r) => setTimeout(r, 2000)); await new Promise<void>((r) => { rec.onstop = () => r(); rec.stop(); });
    const u = new Uint8Array(await new Blob(ch).arrayBuffer()); let s = ""; for (const x of u) s += String.fromCharCode(x); return btoa(s);
  });
  await page.goto("/extract-audio/");
  await page.locator('input[type="file"]').setInputFiles([{ name: "v.webm", mimeType: "video/webm", buffer: Buffer.from(b64, "base64") }]);
  await page.locator("main .action-bar button.btn-primary").click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click({ timeout: 60_000 })]);
  expect(dl.suggestedFilename()).toBe("v (audio).mp3");
  const bytes = await readFile((await dl.path())!);
  expect(bytes.length).toBeGreaterThan(5000);
});
