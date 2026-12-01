import { defineConfig, devices } from "@playwright/test";
// Smoke tests against the deployed site. No local server.
export default defineConfig({
  testDir: "tests/live",
  workers: 2,
  retries: 1, // home-internet hiccups; a real failure fails twice
  use: { baseURL: process.env.LIVE_URL ?? "https://utilityos-alpha.vercel.app" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
