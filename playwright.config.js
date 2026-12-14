import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4173";
export default defineConfig({
  testDir: "./e2e",
  timeout: 15000,
  use: {
    baseURL,
    channel: "chrome",
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
    url: baseURL,
    timeout: 15000,
  },
});
