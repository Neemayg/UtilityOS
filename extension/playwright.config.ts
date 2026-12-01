import { defineConfig } from "@playwright/test";
// Loads the unpacked extension into Chromium; serves the built site as an ordinary page to test against.
export default defineConfig({
  testDir: "tests",
  workers: 1,
  webServer: { command: "npx serve ../web/out -l 4322 --no-clipboard", url: "http://localhost:4322", reuseExistingServer: false },
});
