import { test as base, chromium, type BrowserContext, type Worker } from "@playwright/test";
import path from "node:path";

export const EXT = path.resolve(__dirname, "../src");
export const SITE = "http://localhost:4322";

export const test = base.extend<{ context: BrowserContext; sw: Worker }>({
  context: async ({}, use) => {
    const ctx = await chromium.launchPersistentContext("", {
      channel: "chromium", // full Chromium: extensions are supported in its new headless mode
      args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
    });
    await use(ctx);
    await ctx.close();
  },
  sw: async ({ context }, use) => {
    let [sw] = context.serviceWorkers();
    if (!sw) sw = await context.waitForEvent("serviceworker");
    await use(sw);
  },
});
export { expect } from "@playwright/test";

/** Tab id of the first tab whose URL starts with `prefix`. */
export async function tabId(sw: Worker, prefix: string): Promise<number> {
  return sw.evaluate(async (p) => (await chrome.tabs.query({})).find((t) => (t.url ?? t.pendingUrl ?? "").startsWith(p))!.id!, prefix);
}
