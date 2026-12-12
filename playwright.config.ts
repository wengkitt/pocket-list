import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  use: {
    baseURL: "http://127.0.0.1:3197",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: "npm run start -- -H 127.0.0.1 -p 3197",
    url: "http://127.0.0.1:3197",
    reuseExistingServer: false,
  },
});
