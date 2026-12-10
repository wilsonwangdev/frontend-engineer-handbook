import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4192";

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL, browserName: "chromium" },
  webServer: {
    command: "pnpm dev --host 127.0.0.1 --port 4192 --strictPort",
    url: baseURL,
  },
});
