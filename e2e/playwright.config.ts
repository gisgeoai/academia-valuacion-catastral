import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end and accessibility tests (CLAUDE.md rule 8; DESIGN.md section 10).
 *
 * They run against the production build served by `astro preview`. The preview server does not apply
 * apps/web/public/_headers, so the fixture in csp.ts adds the site's real Content-Security-Policy to
 * every response: a page that only works without the CSP fails here.
 *
 * Locally the system Chrome is used (no browser download); CI installs Playwright's Chromium.
 */
const PUERTO = 4329;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], ...(process.env.CI ? {} : { channel: 'chrome' }) },
    },
    {
      name: 'tableta',
      use: { ...devices['Desktop Chrome'], viewport: { width: 800, height: 1100 }, ...(process.env.CI ? {} : { channel: 'chrome' }) },
    },
  ],
  webServer: {
    command: `npm run build && npx astro preview --ignore-lock --port ${PUERTO}`,
    cwd: '../apps/web',
    url: `http://localhost:${PUERTO}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
