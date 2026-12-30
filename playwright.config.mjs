import { defineConfig } from '@playwright/test';

const live = process.env.PORTFOLIO_LIVE === '1';
const baseURL = live ? 'https://ez4hal.com' : 'http://127.0.0.1:8787';
export default defineConfig({
  testDir: './tests',
  // Only read-only route checks may run against production.
  testMatch: live ? 'pages.spec.mjs' : '*.spec.mjs',
  workers: 1,
  use: { baseURL, channel: 'chrome', viewport: { width: 1280, height: 850 } },
  webServer: live ? undefined : {
    command: 'npm run preview:worker',
    url: baseURL + '/api/message',
    reuseExistingServer: true,
  },
});
