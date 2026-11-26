import { defineConfig } from "@playwright/test";
if (
  process.env.NAMAD_E2E_ISOLATED !== "1" ||
  !/^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.E2E_ORIGIN || "")
) {
  throw new Error(
    "Run browser tests through npm run test:e2e against its isolated loopback server.",
  );
}
export default defineConfig({
  testDir: "./e2e",
  timeout: 180000,
  expect: { timeout: 15000 },
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: process.env.E2E_ORIGIN,
    browserName: "chromium",
    headless: true,
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {},
    trace: "retain-on-failure",
  },
});
