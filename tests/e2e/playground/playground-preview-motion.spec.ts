import { expect, test } from '@playwright/test';

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`switching between component and docs previews respects ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/?lang=en&fps=0#controls-button');
    await expect(page.locator('#controls-button output')).toBeVisible();

    const entrances: { id: string; loading: boolean }[] = [];
    await page.exposeFunction('recordPreviewEntrance', (id: string, loading: boolean) => {
      entrances.push({ id, loading });
    });
    await page.evaluate(() => {
      const browser = window as Window & {
        recordPreviewEntrance?: (id: string, loading: boolean) => Promise<void>;
      };
      document.addEventListener('animationstart', (event) => {
        if (event.animationName !== 'playground-specimen-enter') return;
        if (!(event.target instanceof HTMLElement)) return;
        const region = event.target.closest('[data-design-lab-region]');
        if (region && region.id !== 'controls-button') {
          void browser.recordPreviewEntrance?.(region.id, event.target.ariaBusy === 'true');
        }
      });
    });

    // Force a cold docs preview to stay pending until the placeholder is checked.
    let releasePreview: (() => void) | undefined;
    const previewGate = new Promise<void>((resolve) => {
      releasePreview = resolve;
    });
    await page.route(/\/AppShellExample(?:-[^/]+\.js|\.vue)(?:\?.*)?$/, async (route) => {
      await previewGate;
      await route.continue();
    });

    const visits = [
      { id: 'layout-app-shell', region: 'docs' },
      { id: 'data-display-tabs', region: 'specimen' },
      { id: 'layout-container-query', region: 'docs' },
      { id: 'data-display-tabs', region: 'specimen', back: true },
    ] as const;
    for (const [index, visit] of visits.entries()) {
      if ('back' in visit) {
        await page.goBack();
      } else {
        await page.evaluate((id) => {
          window.location.hash = id;
        }, visit.id);
      }
      const region = page.locator(`#${visit.id}`);
      if (index === 0) {
        try {
          const placeholder = region.locator('[aria-busy="true"]');
          await expect(placeholder).toBeVisible();
          await expect(placeholder).toHaveCSS('animation-name', 'none');
        } finally {
          releasePreview?.();
        }
      }
      await expect(region).toHaveAttribute('data-design-lab-region', visit.region);
      await expect(region.locator('[aria-busy="true"]')).toHaveCount(0);
      if (reducedMotion === 'no-preference') {
        await expect.poll(() => entrances.length).toBe(index + 1);
        expect(entrances[index]).toEqual({ id: visit.id, loading: false });
      } else {
        const content = region.locator(
          '[data-neoverse-layout-handoff$="-content"], [data-neoverse-layout-handoff="docs-body"]',
        );
        await expect(content).toHaveCSS('animation-name', 'none');
      }
    }
  });
}

test('an older slow preview cannot clear the current preview skeleton', async ({ page }) => {
  const firstChunk = /\/AppShellExample(?:-[^/]+\.js|\.vue)(?:\?.*)?$/;
  const secondChunk = /\/LayoutQueryExample(?:-[^/]+\.js|\.vue)(?:\?.*)?$/;
  let releaseFirst = () => undefined;
  let releaseSecond = () => undefined;
  const first = new Promise<void>((resolve) => {
    releaseFirst = resolve;
  });
  const second = new Promise<void>((resolve) => {
    releaseSecond = resolve;
  });
  await page.route(firstChunk, async (route) => {
    await first;
    await route.continue();
  });
  await page.route(secondChunk, async (route) => {
    await second;
    await route.continue();
  });
  try {
    await page.goto('/?lang=en&fps=0#layout-app-shell', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#layout-app-shell [aria-busy="true"]')).toBeVisible();
    await page.evaluate(() => {
      location.hash = 'layout-container-query';
    });
    const during = page.locator('#layout-container-query [aria-busy="true"]');
    await expect(during).toBeVisible();
    await expect(during.locator('.ui-skeleton--static').first()).toBeVisible();
    const firstResponse = page.waitForResponse(firstChunk);
    releaseFirst();
    await (await firstResponse).finished();
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    await expect(during).toBeVisible();
    await expect(page.locator('[data-contract-layout-query]')).toHaveCount(0);
    releaseSecond();
    await expect(page.locator('[data-contract-layout-query]')).toBeVisible();
    await expect(during).toHaveCount(0);
  } finally {
    releaseFirst();
    releaseSecond();
  }
});

test('a failed preview clears its skeleton and offers a reload', async ({ page }) => {
  await page.route(/\/LayoutQueryExample(?:-[^/]+\.js|\.vue)(?:\?.*)?$/, (route) => route.abort());
  await page.goto('/?lang=en&fps=0#layout-container-query', { waitUntil: 'domcontentloaded' });
  const region = page.locator('#layout-container-query');
  await expect(region.getByRole('button', { name: 'Reload preview' })).toBeVisible();
  await expect(region.locator('[aria-busy="true"]')).toHaveCount(0);
  await expect(region.locator('[data-playground-preview-enter]')).toHaveCount(0);
});
