import { defineConfig, devices } from '@playwright/test';

const PORT = 4180;
const inCi = Boolean(process.env['CI']);

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  workers: inCi ? 2 : 3,
  timeout: 45_000,
  expect: { timeout: 15_000 },
  reporter: inCi
    ? [['github'], ['list'], ['html', { open: 'never' }]]
    : [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  webServer: {
    command: `node e2e/server.ts ${PORT}`,
    url: `http://localhost:${PORT}/robots.txt`,
    reuseExistingServer: false
  },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'android', use: devices['Pixel 7'] },
    { name: 'iphone', use: devices['iPhone 15'] }
  ]
});
