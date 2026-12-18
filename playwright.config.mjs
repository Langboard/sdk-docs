import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: process.env.DOCS_URL || 'http://localhost:4398/sdk-docs/',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
  },
  workers: 2,
  timeout: 25000,
});
