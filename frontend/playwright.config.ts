import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests run against the REAL stack:
 *   - Laravel API on http://127.0.0.1:8000 (seeded demo database)
 *   - Vite dev server on http://localhost:5173 (proxies /api to Laravel)
 *
 * Start both before running `npm run e2e` (see docs/INSTALLATION_GUIDE.md).
 * Set PW_CHANNEL=msedge (or chrome) to use an installed browser instead of the bundled Chromium.
 */
const channel = process.env.PW_CHANNEL || undefined

export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e/.results',
  timeout: 120_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['json', { outputFile: 'e2e/.results/report.json' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
    channel,
  },
})
