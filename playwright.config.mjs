import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:8787';
export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.mjs',
  workers: 1,
  use: { baseURL, channel: 'chrome', viewport: { width: 1280, height: 850 } },
  webServer: {
    command: 'npm run preview:worker',
    url: baseURL + '/api/message',
    reuseExistingServer: true,
  },
});
