import { expect, type Locator, test } from '@playwright/test';
import { requireViewTransition } from '../../support/motion';

interface FadeSample {
  outgoing: number;
  incoming: number;
  app: number;
  pointerEvents: string;
  offset: number;
  inert: boolean;
}

// Both handoffs make the skeleton inert before removing it. Sample the live
// layers in that same browser task, before a slow Playwright round trip can miss them.
async function observeFade(skeleton: Locator, incomingSelector: string) {
  const observation = await skeleton.evaluateHandle((outgoing, selector) => {
    let overlap: FadeSample | undefined;
    const observer = new MutationObserver(() => {
      observer.disconnect();
      const incoming = document.querySelector(selector);
      const app = incoming?.closest('#app');
      const exit = outgoing.getAnimations()[0];
      if (!app || !incoming || !exit?.effect) return;

      const midpoint = Number(exit.effect.getComputedTiming().activeDuration) / 2;
      exit.currentTime = midpoint;
      const entrance = incoming.getAnimations().find((effect) => effect instanceof CSSAnimation);
      if (entrance) entrance.currentTime = midpoint;

      const before = outgoing.getBoundingClientRect();
      const after = incoming.getBoundingClientRect();
      overlap = {
        outgoing: Number(getComputedStyle(outgoing).opacity),
        incoming: Number(getComputedStyle(incoming).opacity),
        app: Number(getComputedStyle(app).opacity),
        pointerEvents: getComputedStyle(outgoing).pointerEvents,
        offset: Math.hypot(before.left - after.left, before.top - after.top),
        inert: outgoing.hasAttribute('inert'),
      };
    });
    observer.observe(outgoing, { attributeFilter: ['inert'] });
    return () => {
      if (!overlap) throw new Error(`Missing skeleton fade over ${selector}`);
      return overlap;
    };
  }, incomingSelector);
  return () => observation.evaluate((read) => read());
}

test('switching views fades the page once without dimming the incoming content again', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?lang=en#/components');
  await requireViewTransition(page, 'snapshot');
  for (const [link, content] of [
    ['.library-header [data-playground-link]', '.playground-overview-hero__stage'],
    ['[data-playground-brand-logo]', '.library-site > main, .library-intro h1'],
  ] as const) {
    const [sample] = await Promise.all([
      page.waitForFunction((selector) => {
        const nodes = document.querySelectorAll(selector);
        if (!nodes.length) return;
        const incoming = document
          .getAnimations()
          .find(
            (animation) =>
              animation.effect instanceof KeyframeEffect &&
              animation.effect.pseudoElement === '::view-transition-new(root)',
          );
        if (!incoming?.effect) return;
        return Array.from(nodes, (node) =>
          node
            .getAnimations()
            .some(
              (animation) =>
                animation.effect instanceof KeyframeEffect &&
                animation.effect.getKeyframes().some((frame) => Number(frame.opacity) === 0),
            ),
        );
      }, content),
      page.locator(link).click(),
    ]);
    expect(await sample.jsonValue()).not.toContain(true);
    await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-view-transitioning');
  }
});

test('the same preview footprint stays in place while a deep link loads its chunk', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const layouts = new Set<string>();
  for (const [id, chunk] of [
    ['forms-search-box', 'SearchBoxExample'],
    ['composition-control-cluster', 'ControlCluster'],
    ['layout-container-query', 'LayoutQueryExample'],
    ['materials-core', 'CoreMaterialComparison'],
  ] as const) {
    const boot = Promise.withResolvers<void>();
    const preview = Promise.withResolvers<void>();
    const entry = /\/(?:assets\/playground\.js|src\/main\.ts)(?:\?.*)?$/;
    const component = new RegExp(`/${chunk}(?:-[^/]+\\.js|\\.vue)(?:\\?.*)?$`);
    await page.route(entry, async (route) => {
      await boot.promise;
      await route.continue();
    });
    await page.route(component, async (route) => {
      await preview.promise;
      await route.continue();
    });
    const footprint = (parent: Locator) =>
      parent.locator('.ui-skeleton:visible').evaluateAll((blocks) =>
        blocks.map((block) => {
          const { x, y, width, height } = block.getBoundingClientRect();
          return [x, y, width, height].map(Math.round);
        }),
      );
    try {
      await page.goto(`/?lang=zh&cold=${id}#${id}`, { waitUntil: 'commit' });
      const initial = page.locator(
        '[data-playground-startup] :is(.playground-docs__body, .playground-stage__specimen-content):visible',
      );
      await expect(initial).toHaveCSS('display', 'grid');
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const before = await footprint(initial);
      boot.resolve();
      const loading = page.locator(`#${id} > [aria-busy="true"]`);
      await expect(loading).toBeVisible();
      const pending = await footprint(loading);
      expect(pending, id).toEqual(before);
      expect(pending.length).toBeGreaterThan(0);
      layouts.add(JSON.stringify(pending.map((box) => box.slice(2))));
    } finally {
      boot.resolve();
      preview.resolve();
    }
    await expect(page.locator(`#${id} > [data-playground-preview-enter]`)).toBeVisible();
    await page.unroute(entry);
    await page.unroute(component);
  }
  expect(layouts.size).toBe(4);
});

test('the workspace and slow previews appear behind their fading skeletons', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const startup = Promise.withResolvers<void>();
  const preview = Promise.withResolvers<void>();
  await page.route(/\/(?:assets\/playground\.js|src\/main\.ts)(?:\?.*)?$/, async (route) => {
    await startup.promise;
    await route.continue();
  });
  await page.route(/\/LayoutQueryExample(?:-[^/]+\.js|\.vue)(?:\?.*)?$/, async (route) => {
    await preview.promise;
    await route.continue();
  });

  try {
    await page.goto('/?fps=0#layout-container-query', { waitUntil: 'commit' });
    const app = page.locator('#app');
    const shell = page.locator('[data-playground-startup]');
    await expect(shell).toHaveCSS('opacity', '1');
    const workspace = app.locator('[data-design-lab-workspace]');
    const readStartup = await observeFade(shell, '[data-design-lab-workspace]');
    startup.resolve();
    await expect(shell).toHaveCount(0);
    const reveal = await readStartup();
    expect(reveal.outgoing).toBeGreaterThan(0);
    expect(reveal.outgoing).toBeLessThan(1);
    expect(reveal.pointerEvents).toBe('none');
    expect(reveal.app).toBe(1);
    expect(reveal.incoming).toBe(1);

    const pending = workspace.locator('#layout-container-query > [aria-busy="true"]');
    await expect(pending.locator('.ui-skeleton').first()).toBeVisible();
    const readPreview = await observeFade(
      pending,
      '#layout-container-query > [data-playground-preview-enter]',
    );
    preview.resolve();
    const content = workspace.locator('[data-playground-preview-enter]');
    await expect(pending).toHaveCount(0);
    const overlap = await readPreview();
    expect(overlap.outgoing).toBeGreaterThan(0);
    expect(overlap.outgoing).toBeLessThan(1);
    expect(overlap.incoming).toBe(1);
    expect(overlap.offset).toBeLessThan(1);
    expect(overlap.inert).toBe(true);
    await expect(content.locator('[data-contract-layout-query]')).toBeVisible();
    await expect(content).toHaveCSS('opacity', '1');
  } finally {
    startup.resolve();
    preview.resolve();
  }
});

test('a new Glass preview stays interactive beneath the fading previous view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/playground?material=glass&fps=0#materials-surface');
  await requireViewTransition(page, 'snapshot');
  await expect(page.locator('#materials-surface .ui-surface')).toBeVisible();
  await page.addStyleTag({
    content:
      ':root:has(#controls-button)::view-transition-old(root) { animation-play-state: paused; }',
  });
  await page.evaluate(() => {
    location.hash = 'controls-button';
  });
  const preview = page.locator('#controls-button [data-playground-preview-enter]');
  await expect(preview).toBeVisible();
  const sample = await page.waitForFunction(() => {
    const pseudo = '::view-transition-old(root)';
    const fade = document
      .getAnimations()
      .find(({ effect }) => effect instanceof KeyframeEffect && effect.pseudoElement === pseudo);
    if (!fade?.effect || fade.playState !== 'paused') return;
    fade.currentTime = Number(fade.effect.getComputedTiming().duration) / 2;
    return Number(getComputedStyle(document.documentElement, pseudo).opacity);
  });
  const opacity = await sample.jsonValue();
  expect(opacity).toBeGreaterThan(0);
  expect(opacity).toBeLessThan(1);
  await expect(preview).toHaveCSS('opacity', '1');
  const button = preview.getByRole('button');
  await expect(button).toHaveCSS('backdrop-filter', /blur\(/);
  const output = preview.locator('output');
  const before = await output.innerText();
  await button.click();
  await expect(output).not.toHaveText(before);
  await page.evaluate(() => {
    location.hash = 'data-display-tabs';
  });
  await expect(page.locator('#data-display-tabs')).toBeFocused();
  await expect(page.locator('html')).not.toHaveAttribute('data-neoverse-appearance-motion');
});

interface PreviewEntrance {
  id: string;
  loading: boolean;
  opacity: string;
}

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`switching between component and docs previews respects ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/?lang=en&fps=0#controls-button');
    await expect(page.locator('#controls-button output')).toBeVisible();

    const entrances: PreviewEntrance[] = [];
    await page.exposeFunction('recordPreviewEntrance', (sample: PreviewEntrance) => {
      entrances.push(sample);
    });
    await page.evaluate(() => {
      const browser = window as Window & {
        recordPreviewEntrance?: (sample: PreviewEntrance) => Promise<void>;
      };
      document.addEventListener('animationstart', (event) => {
        if (!(event.target instanceof HTMLElement)) return;
        if (!event.target.hasAttribute('data-playground-preview-enter')) return;
        const region = event.target.closest('[data-design-lab-region]');
        if (region && region.id !== 'controls-button') {
          // A translucent ancestor cuts off the stage backdrop for nested Glass.
          void browser.recordPreviewEntrance?.({
            id: region.id,
            loading: event.target.ariaBusy === 'true',
            opacity: getComputedStyle(event.target).opacity,
          });
        }
      });
    });

    // A cold destination must not evict a usable preview while its chunk loads.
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
      { id: 'materials-surface', region: 'specimen' },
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
          await expect(page.getByRole('progressbar', { name: 'Loading preview…' })).toBeVisible();
          await expect(page.locator('#controls-button output')).toBeVisible();
          await expect(region).toHaveCount(0);
        } finally {
          releasePreview?.();
        }
      }
      await expect(region).toHaveAttribute('data-design-lab-region', visit.region);
      await expect(region.locator('[aria-busy="true"]')).toHaveCount(0);
      if (reducedMotion === 'no-preference') {
        await expect.poll(() => entrances.length).toBe(index + 1);
        expect(entrances[index]).toEqual({ id: visit.id, loading: false, opacity: '1' });
      } else {
        const content = region.locator(
          '[data-neoverse-layout-handoff$="-content"], [data-neoverse-layout-handoff="docs-body"]',
        );
        await expect(content).toHaveCSS('animation-name', 'none');
      }
    }
  });
}

test('a delayed destination cannot replace a later selection or its focus', async ({ page }) => {
  const chunk = /\/AppShellExample(?:-[^/]+\.js|\.vue)(?:\?.*)?$/;
  const gate = Promise.withResolvers<void>();
  await page.route(chunk, async (route) => {
    await gate.promise;
    await route.continue();
  });
  await page.goto('/playground?lang=en&fps=0#controls-button');
  await expect(page.locator('#controls-button output')).toBeVisible();
  try {
    const requested = page.waitForRequest(chunk);
    await page.evaluate(() => {
      location.hash = 'layout-app-shell';
    });
    await requested;
    await page.evaluate(() => {
      location.hash = 'data-display-tabs';
    });
    const tabs = page.locator('#data-display-tabs');
    await expect(tabs).toBeFocused();
    const response = page.waitForResponse(chunk);
    gate.resolve();
    await (await response).finished();
    await expect(page.getByRole('progressbar', { name: 'Loading preview…' })).toHaveCount(0);
    await expect(tabs).toBeFocused();
    await page.goBack();
    await expect(page.locator('#layout-app-shell')).toBeFocused();
    await page.goForward();
    await expect(tabs).toBeFocused();
  } finally {
    gate.resolve();
  }
});

test('an older slow preview cannot clear the current preview skeleton', async ({ page }) => {
  const firstChunk = /\/AppShellExample(?:-[^/]+\.js|\.vue)(?:\?.*)?$/;
  const secondChunk = /\/LayoutQueryExample(?:-[^/]+\.js|\.vue)(?:\?.*)?$/;
  const { promise: first, resolve: releaseFirst } = Promise.withResolvers<void>();
  const { promise: second, resolve: releaseSecond } = Promise.withResolvers<void>();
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
    await expect(during.locator('.ui-skeleton--pulse').first()).toBeVisible();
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

test('failed page changes offer recovery and leave history usable', async ({ page }) => {
  await page.route(/\/AppShellExample(?:-[^/]+\.js|\.vue)(?:\?.*)?$/, (route) => route.abort());
  await page.goto('/playground?lang=en&fps=0#controls-button');
  const output = page.locator('#controls-button output');
  await expect(output).toBeVisible();
  await page.evaluate(() => {
    location.hash = 'layout-app-shell';
  });
  const destination = page.locator('#layout-app-shell');
  await expect(destination.getByRole('button', { name: 'Reload preview' })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Loading preview…' })).toHaveCount(0);
  await page.goBack();
  await expect(output).toBeVisible();
});

test('a failed preview clears its skeleton and offers a reload', async ({ page }) => {
  await page.route(/\/LayoutQueryExample(?:-[^/]+\.js|\.vue)(?:\?.*)?$/, (route) => route.abort());
  await page.goto('/?lang=en&fps=0#layout-container-query', { waitUntil: 'domcontentloaded' });
  const region = page.locator('#layout-container-query');
  await expect(region.getByRole('button', { name: 'Reload preview' })).toBeVisible();
  await expect(region.locator('[aria-busy="true"]')).toHaveCount(0);
  await expect(region.locator('[data-playground-preview-enter]')).toHaveCount(0);
});
