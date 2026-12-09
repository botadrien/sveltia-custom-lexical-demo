import { defineConfig } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4173/sveltia-custom-lexical-demo';

export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1, // OPFS: one origin = one shared storage space between contexts
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    locale: 'en-US', // English Sveltia UI labels in tests
    viewport: { width: 1440, height: 900 },
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  // Locally: serve the build via `vite preview`. In prod (BASE_URL=https://botadrien.github.io/…),
  // no local server is started.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npx vite preview --port 4173 --strictPort',
        url: 'http://localhost:4173/sveltia-custom-lexical-demo/',
        reuseExistingServer: !process.env.CI,
        timeout: 30_000,
      },
});
