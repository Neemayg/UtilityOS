import { test, tabId, SITE } from "./fixtures";
test("popup screenshot", async ({ context, sw }) => {
  const a = await context.newPage(); await a.goto(`${SITE}/`);
  const b = await context.newPage(); await b.goto(`${SITE}/privacy/`);
  await sw.evaluate(async ({ x, y }) => { await (globalThis as any).setTabVolume(x, 0.35); await (globalThis as any).setTabVolume(y, 0); }, { x: await tabId(sw, `${SITE}/`), y: await tabId(sw, `${SITE}/privacy/`) });
  const popup = await context.newPage();
  await popup.setViewportSize({ width: 340, height: 260 });
  await popup.goto(`chrome-extension://${sw.url().split("/")[2]}/popup.html`);
  await popup.getByRole("slider").nth(1).waitFor();
  await popup.screenshot({ path: "../.runner/screens/popup.png" });
});
