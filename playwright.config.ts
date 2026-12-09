import { defineConfig, devices } from '@playwright/test';

// Keep the default stable; allow isolated test runs when another local project owns 3200.
const playgroundPort = Number(process.env.NEOVERSE_UI_PLAYWRIGHT_PORT ?? 3200);
const playgroundBaseUrl = `http://127.0.0.1:${playgroundPort}`;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  // One retry absorbs a transient rendering hiccup without tripling the cost
  // of a genuinely failing test.
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  webServer: {
    command: 'bun apps/playground/src/index.ts',
    url: `${playgroundBaseUrl}/__playground-health`,
    env: {
      PORT: String(playgroundPort),
    },
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: playgroundBaseUrl,
        viewport: { width: 1920, height: 1080 },
        deviceScaleFactor: 1,
        hasTouch: false,
        isMobile: false,
        colorScheme: 'light',
      },
    },
    {
      name: 'mobile',
      ...(process.env.NEOVERSE_UI_E2E_ALL_VIEWPORTS === '1'
        ? {}
        : { grepInvert: /@desktop-baseline\b/ }),
      use: {
        ...devices['Desktop Chrome'],
        baseURL: playgroundBaseUrl,
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
        hasTouch: true,
        isMobile: true,
        colorScheme: 'light',
      },
    },
  ],
});
