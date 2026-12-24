// Tests run the real bundle (npm run dev → dev/build/hacasa-nova.js) in Chromium against tests/server.mjs.
import { defineConfig, devices } from "@playwright/test";

const PORT = 8199;
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.js",
  timeout: 60000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://127.0.0.1:${PORT}`, viewport: { width: 1280, height: 800 } },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } }],
  webServer: { command: `node tests/server.mjs`, env: { PORT: String(PORT) }, url: `http://127.0.0.1:${PORT}/package.json`, reuseExistingServer: !process.env.CI },
});
