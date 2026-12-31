import { defineConfig, devices } from '@playwright/test';
import baseConfig from './playwright.config';

const playgroundPort = Number(process.env.NEOVERSE_UI_PLAYWRIGHT_PORT ?? 3200);
const playgroundBaseUrl = `http://127.0.0.1:${playgroundPort}`;

export default defineConfig({
  ...baseConfig,
  // The component stylesheets already disable the Playground's infinite
  // shimmer/pulse/spinner animations for this media preference, which keeps the
  // software compositor responsive enough for interaction checks.
  // Tests that assert a transition explicitly opt back into normal motion.
  use: { reducedMotion: 'reduce' },
  grepInvert: /@chromium-materials/,
  testMatch: [
    '**/accessibility/layout-query.spec.ts',
    '**/accessibility/app-shell.spec.ts',
    '**/accessibility/layout-schema.spec.ts',
    '**/accessibility/layout-preset-motion.spec.ts',
    '**/accessibility/action-focus.spec.ts',
    '**/materials/materials.spec.ts',
    '**/materials/material-scopes.spec.ts',
    '**/materials/component-materials.spec.ts',
    '**/materials/material-switching.spec.ts',
    '**/materials/corner-geometry.spec.ts',
    '**/components/forms.spec.ts',
    '**/components/date-field.spec.ts',
    '**/components/form-feedback.spec.ts',
    '**/overlays/dialog.spec.ts',
    '**/overlays/overlays.spec.ts',
    '**/overlays/toast.spec.ts',
    '**/overlays/image-preview.spec.ts',
    '**/overlays/command.spec.ts',
    '**/overlays/overlay-layering.spec.ts',
    '**/overlays/context-menu.spec.ts',
    '**/components/navigation.spec.ts',
    '**/components/scroll-containment.spec.ts',
    '**/components/tabs.spec.ts',
    '**/components/dock-indicator.spec.ts',
    '**/components/navigation-drag.spec.ts',
    '**/components/segmented-control.spec.ts',
    '**/motion/segmented-appearance.spec.ts',
    '**/components/avatar.spec.ts',
    '**/components/surfaces.spec.ts',
    '**/components/table-navigation.spec.ts',
    '**/components/time-picker.spec.ts',
    '**/components/scroll-area.spec.ts',
    '**/motion/declarative-motion.spec.ts',
    '**/motion/layout-size.spec.ts',
    '**/motion/multiselect-tags.spec.ts',
    '**/motion/motion.spec.ts',
    '**/parity/parity.spec.ts',
  ],
  projects: [
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        baseURL: playgroundBaseUrl,
        viewport: { width: 1440, height: 900 },
        colorScheme: 'light',
      },
    },
    {
      name: 'webkit',
      // On the software-rendered CI runner WebKit needs roughly twice as long
      // per interaction as Chromium/Firefox. Assertions and retries stay
      // unchanged; only the wall-clock budget for the same work is extended.
      timeout: 60_000,
      use: {
        ...devices['Desktop Safari'],
        baseURL: playgroundBaseUrl,
        viewport: { width: 1440, height: 900 },
        colorScheme: 'light',
      },
    },
  ],
});
