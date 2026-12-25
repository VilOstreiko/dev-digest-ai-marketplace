import { defineConfig, devices } from '@playwright/test';
import site from './site.config.json' with { type: 'json' };

const base = new URL(site.siteUrl).pathname;
const servers = { marketplace: 4171, empty: 4172 };

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${servers.marketplace}${base}`,
    permissions: ['clipboard-read', 'clipboard-write'],
    trace: 'retain-on-failure',
  },
  webServer: Object.entries(servers).map(([fixture, port]) => ({
    command: `node tests/server.mjs .fixtures/${fixture}/dist ${port}`,
    url: `http://localhost:${port}${base}`,
  })),
});
