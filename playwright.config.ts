import { defineConfig } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config();   // load .env before tests evaluate their skip conditions

/**
 * playwright.config.ts
 * -----------------------------------------------------------------------------
 * We use Playwright purely as a TEST RUNNER (not a browser) here, because the
 * subject under test is an API, not a web page. Playwright gives us parallelism,
 * great assertions, retries, and an HTML report out of the box.
 */
export default defineConfig({
  testDir: './tests',
  // Match both unit and e2e spec files.
  testMatch: ['**/*.spec.ts'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/playwright-html', open: 'never' }],
  ],
  use: {
    // No browser needed; these are API/logic tests.
    trace: 'off',
  },
  timeout: 30_000,
});
