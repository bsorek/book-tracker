import { defineConfig, devices } from "@playwright/test";

const port = 3100;

// Runs against the production build (`npm run build` first) with a fresh in-memory database.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: `http://127.0.0.1:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npx next start --hostname 127.0.0.1 --port ${port} > .next/playwright-server.log`,
    url: `http://127.0.0.1:${port}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: { PGLITE_DIR: "memory://", DATABASE_URL: "", NEXT_TELEMETRY_DISABLED: "1" },
  },
});
