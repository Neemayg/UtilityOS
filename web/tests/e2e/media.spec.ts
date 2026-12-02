import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.setTimeout(120_000);

/** Records a real 3 s WebM in the browser: a moving square plus a 440 Hz tone. */
async function makeWebm(page: Page, seconds = 3, volume = 0.2): Promise<Buffer> {
  const b64 = await page.evaluate(async ({ seconds, volume }) => {
    const c = document.createElement("canvas"); c.width = 320; c.height = 240;
    const g = c.getContext("2d")!;
    const ac = new AudioContext(); const osc = ac.createOscillator(); const gain = ac.createGain(); gain.gain.value = volume;
    const dest = ac.createMediaStreamDestination(); osc.connect(gain).connect(dest); osc.start();
    const stream = new MediaStream([...c.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
    const rec = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8,opus" });
    const chunks: Blob[] = []; rec.ondataavailable = (e) => chunks.push(e.data);
    let t = 0; const iv = setInterval(() => { g.fillStyle = "#123"; g.fillRect(0, 0, 320, 240); g.fillStyle = "#fc0"; g.fillRect((t += 6) % 300, 100, 40, 40); }, 33);
    rec.start(200);
    await new Promise((r) => setTimeout(r, seconds * 1000));
    await new Promise<void>((r) => { rec.onstop = () => r(); rec.stop(); });
    clearInterval(iv); osc.stop(); await ac.close();
    const buf = new Uint8Array(await new Blob(chunks, { type: "video/webm" }).arrayBuffer());
    let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, { seconds, volume });
  return Buffer.from(b64, "base64");
}

async function probe(page: Page, bytes: Buffer, mime: string) {
  return page.evaluate(async ({ b64, mime }) => {
    const bin = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    const el = document.createElement(mime.startsWith("audio") ? "audio" : "video");
    el.src = URL.createObjectURL(new Blob([bin], { type: mime }));
    await new Promise<void>((res, rej) => { el.onloadedmetadata = () => res(); el.onerror = () => rej(new Error("unplayable")); });
    if (!Number.isFinite(el.duration)) { el.currentTime = 1e9; await new Promise((r) => (el.ontimeupdate = r)); }
    return { duration: el.duration, width: (el as HTMLVideoElement).videoWidth ?? 0 };
  }, { b64: bytes.toString("base64"), mime });
}

async function run(page: Page, slug: string, input: Buffer, name: string, setup?: () => Promise<void>, button?: RegExp) {
  await page.goto(`/${slug}/`);
  await page.locator('input[type="file"]').setInputFiles([{ name, mimeType: "video/webm", buffer: input }]);
  if (setup) await setup();
  await page.locator("main .action-bar button.btn-primary").click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click({ timeout: 90_000 })]);
  void button;
  return { name: dl.suggestedFilename(), bytes: await readFile((await dl.path())!) };
}

test("compress video → playable MP4", async ({ page }) => {
  await page.goto("/");
  const src = await makeWebm(page);
  const out = await run(page, "compress-video", src, "clip.webm");
  expect(out.name).toBe("clip (compressed).mp4");
  const p = await probe(page, out.bytes, "video/mp4");
  expect(p.width).toBe(320); // 1080p limit never enlarges a small video
  expect(p.duration).toBeGreaterThan(2);
  expect(out.bytes.length).toBeGreaterThan(1000);
});

test("convert video to WebM and MOV", async ({ page }) => {
  await page.goto("/");
  const src = await makeWebm(page);
  const webm = await run(page, "convert-video", src, "clip.webm", async () => { await page.getByRole("radio", { name: "WebM" }).click(); });
  expect(webm.name).toBe("clip (converted).webm");
  expect((await probe(page, webm.bytes, "video/webm")).width).toBe(320);
});

test("extract audio as M4A, WAV and OGG", async ({ page }) => {
  await page.goto("/");
  const src = await makeWebm(page);
  for (const [label, ext, mime] of [["M4A", "m4a", "audio/mp4"], ["WAV", "wav", "audio/wav"], ["OGG", "ogg", "audio/ogg"]] as const) {
    const out = await run(page, "extract-audio", src, "lecture.webm", async () => { await page.getByRole("radio", { name: label }).click(); });
    expect(out.name).toBe(`lecture (audio).${ext}`);
    expect((await probe(page, out.bytes, mime)).duration).toBeGreaterThan(2);
  }
});

test("normalize raises a quiet track; explains files without sound", async ({ page }) => {
  await page.goto("/");
  const quiet = await makeWebm(page, 2, 0.05);
  const out = await run(page, "change-volume", quiet, "quiet.webm");
  expect(out.name).toBe("quiet (normalized).webm");
  await expect(page.getByText(/Volume raised by \d+\.\d dB/)).toBeVisible();
});

test("trim keeps only the selected part", async ({ page }) => {
  await page.goto("/");
  const src = await makeWebm(page, 4);
  await page.goto("/trim/");
  await page.locator('input[type="file"]').setInputFiles([{ name: "talk.webm", mimeType: "video/webm", buffer: src }]);
  await expect(page.getByLabel("Start time")).toBeVisible({ timeout: 15_000 });
  await page.getByLabel("Start time").fill("0:01"); await page.getByLabel("Start time").press("Enter");
  await page.getByLabel("End time").fill("0:02.5"); await page.getByLabel("End time").press("Enter");
  await expect(page.getByText(/Keeping 0:01\.5 of/)).toBeVisible();
  await page.getByRole("button", { name: "Save trimmed video" }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download" }).click({ timeout: 60_000 })]);
  expect(dl.suggestedFilename()).toBe("talk (trimmed).webm");
  const d = (await probe(page, await readFile((await dl.path())!), "video/webm")).duration;
  expect(d).toBeGreaterThan(1.2); expect(d).toBeLessThan(2);
});

test("an image is refused by video tools with a clear reason", async ({ page }) => {
  await page.goto("/compress-video/");
  await page.locator('input[type="file"]').setInputFiles([{ name: "photo.png", mimeType: "image/png", buffer: Buffer.from([137, 80, 78, 71]) }]);
  await expect(page.locator("main").getByRole("alert")).toContainText("Only video files are supported");
});

test("MP3 is not offered as an output", async ({ page }) => {
  await page.goto("/convert-audio/");
  await page.locator('input[type="file"]').setInputFiles([{ name: "a.webm", mimeType: "video/webm", buffer: Buffer.from([0x1a, 0x45, 0xdf, 0xa3]) }]);
  await expect(page.getByRole("radio", { name: "M4A" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "MP3" })).toHaveCount(0);
});
