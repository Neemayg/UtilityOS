import { defineConfig, devices } from "@playwright/test";
// Smoke tests against the deployed site. No local server.
export default defineConfig({
  testDir: "tests/live",
  use: { baseURL: process.env.LIVE_URL ?? "https://utilityos-alpha.vercel.app" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
