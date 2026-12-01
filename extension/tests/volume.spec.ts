import { test, expect, tabId, SITE } from "./fixtures";

const addAudio = (page: import("@playwright/test").Page) => page.evaluate(() => { const a = new Audio(); a.id = "a"; a.volume = 1; document.body.appendChild(a); });
const actual = (page: import("@playwright/test").Page) => page.evaluate(() => (window as any).__utilityosVolume.actual(document.getElementById("a")));
const visible = (page: import("@playwright/test").Page) => page.evaluate(() => (document.getElementById("a") as HTMLAudioElement).volume);

test("sets one tab's volume; the page still sees its own volume; other tabs untouched", async ({ context, sw }) => {
  const a = await context.newPage(); await a.goto(`${SITE}/`); await addAudio(a);
  const b = await context.newPage(); await b.goto(`${SITE}/privacy/`); await addAudio(b);
  const id = await tabId(sw, `${SITE}/`);
  await sw.evaluate(({ id }) => (globalThis as any).setTabVolume(id, 0.3), { id });
  await expect.poll(() => actual(a)).toBeCloseTo(0.3);
  expect(await visible(a)).toBe(1);
  expect(await actual(b)).toBe(1);
  // The page changes its own volume: output stays scaled.
  await a.evaluate(() => { (document.getElementById("a") as HTMLAudioElement).volume = 0.5; });
  expect(await actual(a)).toBeCloseTo(0.15);
  expect(await visible(a)).toBe(0.5);
});

test("elements added later, Web Audio and same-origin iframes are scaled", async ({ context, sw }) => {
  const page = await context.newPage(); await page.goto(`${SITE}/`);
  const id = await tabId(sw, `${SITE}/`);
  await sw.evaluate(({ id }) => (globalThis as any).setTabVolume(id, 0.25), { id });
  await expect.poll(() => page.evaluate(() => (window as any).__utilityosVolume.factor())).toBe(0.25);
  await addAudio(page);
  await expect.poll(() => actual(page)).toBeCloseTo(0.25);
  const gain = await page.evaluate(() => { const ctx = new AudioContext(); const d = ctx.destination as unknown as GainNode; return d instanceof GainNode ? d.gain.value : -1; });
  expect(gain).toBeCloseTo(0.25);
  await page.evaluate(() => new Promise<void>((r) => { const f = document.createElement("iframe"); f.src = "/privacy/"; f.onload = () => r(); document.body.appendChild(f); }));
  const frame = page.frames().find((f) => f.url().includes("/privacy/"))!;
  await frame.evaluate(() => { const a = new Audio(); a.id = "fa"; document.body.appendChild(a); });
  await expect.poll(() => frame.evaluate(() => (window as any).__utilityosVolume.actual(document.getElementById("fa")))).toBeCloseTo(0.25);
});

test("volume survives a reload of the tab", async ({ context, sw }) => {
  const page = await context.newPage(); await page.goto(`${SITE}/`);
  const id = await tabId(sw, `${SITE}/`);
  await sw.evaluate(({ id }) => (globalThis as any).setTabVolume(id, 0.4), { id });
  await page.reload();
  await addAudio(page);
  await expect.poll(() => actual(page)).toBeCloseTo(0.4);
});

test("popup lists the adjusted tab and its slider changes the volume; mute", async ({ context, sw }) => {
  const page = await context.newPage(); await page.goto(`${SITE}/`); await addAudio(page);
  const id = await tabId(sw, `${SITE}/`);
  await sw.evaluate(({ id }) => (globalThis as any).setTabVolume(id, 0.8), { id });
  const extId = sw.url().split("/")[2];
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extId}/popup.html`);
  const slider = popup.getByRole("slider").first();
  await expect(slider).toHaveValue("80");
  await slider.fill("50");
  await expect.poll(() => actual(page)).toBeCloseTo(0.5);
  await popup.getByRole("button", { name: "Mute" }).first().click();
  await expect.poll(() => actual(page)).toBe(0);
  await popup.getByRole("button", { name: "Unmute" }).first().click();
  await expect.poll(() => actual(page)).toBeCloseTo(0.5);
});

test("the shortcut handler opens UtilityOS (or focuses it)", async ({ sw }) => {
  const first = await sw.evaluate(() => (globalThis as any).openUtilityOS());
  const second = await sw.evaluate(() => (globalThis as any).openUtilityOS());
  expect(second).toBe(first); // reused, not a second tab
  const urls = await sw.evaluate(async () => (await chrome.tabs.query({})).map((t) => t.url || t.pendingUrl));
  expect(urls.filter((u) => u?.startsWith("https://utilityos-alpha.vercel.app/"))).toHaveLength(1);
});
