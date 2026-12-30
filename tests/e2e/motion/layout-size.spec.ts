import type { Locator, Page } from '@playwright/test';
import { adapters, expect, expectNoPageOverflow, test } from '../../support/e2e';
import { showInspector, switchToChinese, usesDrawers } from '../../support/playground';

for (const material of ['solid', 'frosted', 'glass'] as const) {
  test(`Pages reserve the scaled inline Dock height with ${material} surfaces`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/frame?theme=light&lang=en&material=${material}#dock`);
    for (const specimen of ['standard', 'compact']) {
      const dock = page.locator(`[data-dock-specimen="${specimen}"] nav`);
      await expect(dock.getByRole('radio').first()).toBeVisible();
      const sizes = await dock.evaluate((shell) => {
        const spacer = document.createElement('div');
        spacer.style.position = 'absolute';
        document.body.append(spacer);
        const sizes = [];
        for (const scale of ['md', 'lg']) {
          // Both language specimens start at md. Exercise the same shell at lg.
          if (scale === 'lg') {
            shell.classList.replace('ui-control-surface--scale-md', 'ui-control-surface--scale-lg');
          }
          spacer.style.height = `var(--neoverse-dock-inline-height-${scale})`;
          for (const rootSize of [16, 20]) {
            document.documentElement.style.fontSize = `${rootSize}px`;
            sizes.push({
              scale,
              rootSize,
              reserved: spacer.getBoundingClientRect().height,
              actual: shell.getBoundingClientRect().height,
            });
          }
        }
        spacer.remove();
        return sizes;
      });
      for (const { scale, rootSize, reserved, actual } of sizes) {
        const context = `${specimen} ${scale} at ${rootSize}px: reserved ${reserved}, got ${actual}`;
        expect(Math.abs(reserved - actual), context).toBeLessThan(0.1);
      }
    }
  });
}

function pauseDockWidths(dock: Locator, progress = 0.5) {
  return dock.evaluateHandle((root, fraction) => {
    const widths: Animation[] = [];
    root.addEventListener(
      'neoverse-motion-start',
      () => {
        for (const link of root.querySelectorAll('a')) {
          for (const animation of link.getAnimations()) {
            const effect = animation.effect;
            if (!(effect instanceof KeyframeEffect) || !effect.getKeyframes()[0]?.width) continue;
            animation.pause();
            animation.currentTime = Number(effect.getTiming().duration) * fraction;
            widths.push(animation);
          }
        }
      },
      { once: true },
    );
    return widths;
  }, progress);
}

function englishToggle(page: Page, mobile: boolean) {
  return mobile
    ? page.getByRole('button', { name: /^切换语言/ })
    : page.locator('[data-neoverse-layout-handoff="toolbar-language"] [role="radio"]').first();
}

async function expectDockAlignment(dock: Locator) {
  await expect
    .poll(() =>
      dock.evaluate((root) => {
        const link = root.querySelector('a[aria-current]')?.getBoundingClientRect();
        const plate = root.querySelector('.ui-dock__selection')?.getBoundingClientRect();
        if (!link || !plate) throw new Error('Missing selected Dock link or plate');
        return Math.max(Math.abs(link.left - plate.left), Math.abs(link.right - plate.right));
      }),
    )
    .toBeLessThan(0.5);
}

for (const [adapter, url, selector, language] of [
  [
    'Vue',
    '/frame?theme=light&lang=en&material=solid#dock',
    '[data-dock-specimen="standard"] nav',
    null,
  ],
  [
    'React',
    '/react-fixture?lang=en&material=solid',
    '[data-parity-dock]',
    '[data-react-adapter="UiSegmentedControl"]',
  ],
] as const) {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`${adapter} Dock follows translated links with motion preference ${reducedMotion}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto(url);
      const dock = page.locator(selector);
      const indicator = dock.locator('.ui-control-surface__indicator');
      await expect(indicator).toHaveAttribute('data-ready', 'true');
      await page.evaluate(() => document.fonts.ready);
      const destination = dock.getByRole('link').nth(1);
      await destination.click();
      await expect(destination).toHaveAttribute('aria-current', 'page');
      const width = () =>
        destination.evaluate((item) => Number.parseFloat(getComputedStyle(item).width));
      const before = await width();
      const run = await pauseDockWidths(dock);
      await (language ? page.locator(language) : dock).getByRole('radio').last().click();
      const moving = reducedMotion === 'no-preference';
      const count = await run.evaluate((animations) => animations.length);
      expect(count > 0).toBe(moving);
      await expect(indicator).toHaveCSS('transition-duration', '0s');
      const mid = await width();
      expect(mid).toBeLessThan(before);
      await expectDockAlignment(dock);
      if (moving) {
        await run.evaluate((animations) => {
          for (const animation of animations) animation.finish();
        });
        await expect(indicator).not.toHaveCSS('transition-duration', '0s');
        expect(await width()).toBeLessThan(mid);
      }
      await run.dispose();
    });
  }
}

test('Dock links shrink around their icons and keep the selection aligned in compact mode', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&lang=en&material=solid&fps=0#dock-component');
  const dock = page.locator('#dock-component nav');
  const second = dock.getByRole('link').nth(1);
  await second.press('Enter');
  await expect(second).toHaveAttribute('aria-current', 'location');
  await expect(dock.locator('.ui-control-surface__indicator')).toHaveAttribute(
    'data-ready',
    'true',
  );
  await page.evaluate(() => document.fonts.ready);
  const label = await second.innerText();
  const item = dock.locator('a[aria-current]');
  const width = () => item.evaluate((link) => link.getBoundingClientRect().width);
  const mobile = usesDrawers(page);
  const inspector = await showInspector(page, mobile);
  const toggle = inspector.locator('[data-specimen-control="compact"]').getByRole('switch');
  const before = await width();
  // Sample early enough that the shrinking viewport still shows part of the label.
  const paused = await pauseDockWidths(dock, 0.125);
  await toggle.press('Space');
  expect(await paused.evaluate((widths) => widths.length)).toBe(await dock.locator('a').count());
  const during = await width();
  expect(during).toBeLessThan(before);
  await expectDockAlignment(dock);
  const text = item.locator('.ui-navigation-item__label');
  await expect(text).toHaveCSS('text-overflow', 'clip');
  await expect(text).toHaveCSS('opacity', '1');
  await expect(item.locator('.ui-action__content')).toHaveCSS('opacity', '1');
  expect(
    await text.evaluate((node) => node.clientWidth > 0 && node.clientWidth < node.scrollWidth),
  ).toBe(true);
  await paused.evaluate((widths) => {
    for (const animation of widths) animation.finish();
  });
  await paused.dispose();
  expect(await width()).toBeLessThan(during);
  const compact = await item.evaluate((link) => {
    const box = link.getBoundingClientRect();
    const icon = link.querySelector('svg')?.getBoundingClientRect();
    if (!icon) throw new Error('Missing compact navigation icon');
    return {
      square: Math.abs(box.width - box.height),
      offset: Math.abs(icon.left + icon.width / 2 - box.left - box.width / 2),
    };
  });
  expect(compact.square).toBeLessThan(0.5);
  expect(compact.offset).toBeLessThan(0.5);
  if (mobile) await page.keyboard.press('Escape');
  await expect(second).toHaveAccessibleName(label);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await showInspector(page, mobile);
  await toggle.press('Space');
  expect(await width()).toBeCloseTo(before, 0);
});

test('Settings density changes the spacing between fields and respects the static preview', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?theme=light&lang=en&fps=0#composition-settings-panel');
  const settings = page.locator('[data-composition-scene="settings-panel"]');
  const options = settings.locator('[data-settings-card="appearance"]').getByRole('radio');
  const gap = () => settings.evaluate((root) => Number.parseFloat(getComputedStyle(root).rowGap));
  const compact = await gap();
  await settings.evaluate((root) => {
    // WebKit can deliver transitionrun after the spacing change has finished.
    const density = new MutationObserver(() => {
      density.disconnect();
      for (const animation of root.getAnimations()) {
        if (!(animation instanceof CSSTransition) || !animation.effect) continue;
        animation.pause();
        animation.currentTime = Number(animation.effect.getTiming().duration) / 4;
      }
    });
    density.observe(root, { attributes: true, attributeFilter: ['data-density'] });
  });
  await options.last().click();
  await expect.poll(gap).toBeGreaterThan(compact);
  const during = await gap();
  await settings.evaluate((root) => {
    for (const animation of root.getAnimations()) animation.finish();
  });
  expect(await gap()).toBeGreaterThan(during);
  await settings
    .locator('[data-settings-card="behavior"]')
    .getByRole('switch')
    .last()
    .press('Space');
  await options.first().click();
  expect(await gap()).toBe(compact);
});

for (const adapter of adapters) {
  test(`${adapter.name} terminal spacing changes with density unless motion is reduced`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto(adapter.url('light', 'terminal'));
    const terminal = page.locator('.ui-terminal-surface').first();
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      await page.emulateMedia({ reducedMotion });
      const moving = reducedMotion === 'no-preference';
      const values = await terminal.evaluate((root, expand) => {
        const header = root.querySelector('.ui-terminal-surface__header');
        const body = root.querySelector('.ui-terminal-surface__body');
        const transcript = root.querySelector('.ui-terminal-transcript');
        const line = transcript?.querySelector('.ui-terminal-line');
        if (!header || !body || !transcript || !line) throw new Error('Missing terminal content');
        const read = () => ({
          headerInset: Number.parseFloat(getComputedStyle(header).paddingTop),
          bodyInset: Number.parseFloat(getComputedStyle(body).paddingLeft),
          lineHeight: Number.parseFloat(getComputedStyle(line).lineHeight),
        });
        const before = read();
        root.setAttribute('data-density', expand ? 'expanded' : 'compact');
        transcript.setAttribute('data-density', expand ? 'compact' : 'comfortable');
        const transitions = [header, body, transcript]
          .flatMap((node) => node.getAnimations())
          .filter((motion) => motion instanceof CSSTransition);
        for (const motion of transitions) {
          if (!motion.effect) continue;
          motion.pause();
          motion.currentTime = Number(motion.effect.getTiming().duration) / 4;
        }
        const during = read();
        for (const motion of transitions) motion.finish();
        return { before, during, after: read() };
      }, moving);
      for (const key of ['headerInset', 'bodyInset', 'lineHeight'] as const) {
        const start = values.before[key];
        const mid = values.during[key];
        const end = values.after[key];
        expect(start).not.toBe(end);
        if (moving) {
          expect(mid).toBeGreaterThan(Math.min(start, end));
          expect(mid).toBeLessThan(Math.max(start, end));
        } else expect(mid).toBe(end);
      }
    }
  });

  test(`${adapter.name} empty state icons resize with the compact row`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(adapter.url('light', 'data-display-empty-state'));
    const sample = page.locator('[data-empty-state-sample="onboarding"]');
    const sizes = await sample.evaluate(async (root) => {
      const icon = root.querySelector('.ui-empty-state__icon');
      if (!icon) throw new Error('Missing empty state icon');
      const measured = Promise.withResolvers<void>();
      const observer = new ResizeObserver(() => measured.resolve());
      observer.observe(icon);
      await measured.promise;
      observer.disconnect();
      const before = icon.getBoundingClientRect().width;
      root.setAttribute('data-empty-state-variant', 'compact');
      await Promise.resolve();
      const size = icon
        .getAnimations()
        .find(
          ({ effect }) =>
            effect instanceof KeyframeEffect &&
            effect.getKeyframes().some((frame) => 'width' in frame),
        );
      if (!size?.effect) throw new Error('Missing icon size motion');
      size.pause();
      size.currentTime = Number(size.effect.getTiming().duration) / 4;
      const during = icon.getBoundingClientRect().width;
      size.finish();
      return { before, during, after: icon.getBoundingClientRect().width };
    });
    expect(sizes.during).toBeLessThan(sizes.before);
    expect(sizes.during).toBeGreaterThan(sizes.after);
  });

  test(`${adapter.name} grouped sidebar links immediately fit a narrower navigation row`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(adapter.url('light', 'navigation-sidebar'));
    const scope =
      adapter.name === 'Vue' ? '#navigation-sidebar' : '[data-react-adapter="UiSidebar"]';
    const link = page.locator(scope).getByRole('listitem').first().getByRole('link');
    await expect(link).toBeVisible();
    const sizes = await link.evaluate(async (item) => {
      const row = item.parentElement;
      if (!(item instanceof HTMLElement) || !row) throw new Error('Missing navigation row');
      const before = item.offsetWidth;
      row.style.inlineSize = `${before - 16}px`;
      await Promise.resolve();
      return { before, row: row.offsetWidth, item: item.offsetWidth };
    });
    expect(sizes.row).toBeLessThan(sizes.before);
    expect(sizes.item).toBe(sizes.row);
  });
}

test.describe('layout size motion on cards and surfaces', () => {
  test('component sizing changes animate outside independently managed motion stages', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/frame?theme=light&lang=en#foundation-motion-playground');
    const sample = page.locator('[data-motion-size-sample="text"]');
    await expect(sample).toBeVisible();
    const attributes = [
      'data-size',
      'data-scale',
      'data-density',
      'data-compact',
      'data-variant',
      'data-surface',
      'data-empty-state-variant',
      'data-orientation',
    ];
    // Consumer CSS can change a box through a single attribute, without a class update.
    await page.addStyleTag({
      content: attributes
        .map(
          (name, index) =>
            `:is([data-motion-size-sample], [data-motion-width-target])[${name}="expanded"] {
              height: ${80 + index * 16}px;
            }`,
        )
        .join('\n'),
    });
    const frames = await sample.evaluate(async (button, names) => {
      if (!(button instanceof HTMLElement)) throw new Error('Missing sample button');
      const card = document.querySelector<HTMLElement>('[data-motion-width-target]');
      if (!card) throw new Error('Missing independent width group');
      const measured = Promise.withResolvers<void>();
      const observer = new ResizeObserver(() => measured.resolve());
      observer.observe(button);
      await measured.promise;
      observer.disconnect();

      const samples = [];
      for (const name of names) {
        const before = button.offsetHeight;
        button.setAttribute(name, 'expanded');
        card.setAttribute(name, 'expanded');
        await Promise.resolve();
        const animation = button
          .getAnimations()
          .find(
            (entry) =>
              entry.effect instanceof KeyframeEffect &&
              entry.effect.getKeyframes().some((frame) => 'height' in frame),
          );
        if (!animation?.effect) throw new Error(`No height transition for ${name}`);
        animation.pause();
        animation.currentTime = Number(animation.effect.getComputedTiming().endTime) / 4;
        const during = button.offsetHeight;
        const independent = card.offsetHeight;
        const finished = animation.finished;
        animation.finish();
        await finished;
        samples.push({ before, during, after: button.offsetHeight, independent });
      }
      return samples;
    }, attributes);
    for (const { before, during, after, independent } of frames) {
      expect(during).toBeGreaterThan(before);
      expect(during).toBeLessThan(after);
      expect(independent).toBe(after);
    }
  });

  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`the overview introduction shrinks without resizing the sample with motion preference ${reducedMotion}`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto('/playground?theme=light&lang=en&fps=0');
      const sample = page.locator('[data-overview-hero] .playground-overview-hero__sample');
      const intro = page.locator('[data-overview-hero] header');
      await expect(sample).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const initialSample = await sample.boundingBox();
      const height = () => intro.evaluate((node) => node.getBoundingClientRect().height);
      const before = await height();
      const observation = await intro.evaluateHandle((node) => {
        const state = { shrinking: false, animated: false };
        document.addEventListener('neoverse-motion-start', () => {
          for (const animation of node.getAnimations()) {
            if (!(animation.effect instanceof KeyframeEffect)) continue;
            const frames = animation.effect.getKeyframes();
            const from = frames.at(0)?.height;
            const to = frames.at(-1)?.height;
            if (from === undefined || to === undefined) continue;
            state.animated = true;
            if (Number.parseFloat(String(from)) > Number.parseFloat(String(to)))
              state.shrinking = true;
          }
        });
        return state;
      });
      await switchToChinese(page, testInfo.project.name === 'mobile');
      await expect.poll(height).toBeLessThan(before);
      await expect.poll(() => intro.evaluate((node) => node.getAnimations().length)).toBe(0);
      const animate = reducedMotion === 'no-preference';
      expect(await observation.jsonValue()).toEqual({ animated: animate, shrinking: animate });
      expect(await height()).toBeLessThan(before);
      expect((await sample.boundingBox())?.height).toBe(initialSample?.height);
      await expectNoPageOverflow(page);
    });
  }

  test('text segmented controls keep option labels on one line during locale width transitions', async ({
    page,
  }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/playground?theme=light&lang=zh&fps=0');
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    const segments = mobile
      ? page.getByRole('main').getByRole('radiogroup')
      : page.locator('[data-playground-material-control="segments"]');
    await expect(segments).toBeVisible();
    const beforeHeight = await segments.evaluate((node) => node.getBoundingClientRect().height);
    const capturePromise = segments.evaluate((control) => {
      const app = document.getElementById('app');
      if (!app) throw new Error('Missing playground root');
      return new Promise<{
        animatedOptions: number;
        maxLines: number;
        lockedLabels: number;
        midHeight: number;
      }>((resolve, reject) => {
        const timer = window.setTimeout(
          () => reject(new Error('Size motion did not start during locale switch')),
          5000,
        );
        const onStart = () => {
          const options = Array.from(
            control.querySelectorAll<HTMLElement>('.ui-segmented-control__option'),
          );
          const running = options.flatMap((option) =>
            option
              .getAnimations()
              .filter(
                (entry) =>
                  entry.effect instanceof KeyframeEffect &&
                  entry.effect.getKeyframes().some((frame) => 'width' in frame),
              ),
          );
          if (running.length === 0) return;
          app.removeEventListener('neoverse-motion-start', onStart);
          window.clearTimeout(timer);

          const paused = [
            ...control.getAnimations(),
            ...options.flatMap((option) => option.getAnimations()),
            ...Array.from(control.querySelectorAll('.ui-segmented-control__label')).flatMap(
              (label) => label.getAnimations(),
            ),
          ];
          for (const animation of paused) {
            animation.pause();
            animation.currentTime = 0;
          }

          let maxLines = 0;
          let lockedLabels = 0;
          for (const option of options) {
            const label = option.querySelector<HTMLElement>('.ui-segmented-control__label');
            if (!label) continue;
            if (label.getAnimations().length > 0) lockedLabels += 1;
            const range = document.createRange();
            range.selectNodeContents(label);
            const tops: number[] = [];
            for (const rect of range.getClientRects()) {
              if (rect.width <= 0.5 || rect.height <= 0.5) continue;
              if (!tops.some((top) => Math.abs(top - rect.top) < 4)) tops.push(rect.top);
            }
            maxLines = Math.max(maxLines, tops.length);
          }
          const midHeight = control.getBoundingClientRect().height;
          for (const animation of paused) animation.play();
          resolve({
            animatedOptions: running.length,
            maxLines,
            lockedLabels,
            midHeight,
          });
        };
        app.addEventListener('neoverse-motion-start', onStart);
      });
    });

    await englishToggle(page, mobile).click();

    const sample = await capturePromise;
    expect(sample.animatedOptions).toBeGreaterThan(0);
    expect(sample.lockedLabels).toBe(sample.animatedOptions);
    expect(sample.maxLines).toBe(1);
    expect(Math.abs(sample.midHeight - beforeHeight)).toBeLessThan(1);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect.poll(() => segments.evaluate((node) => node.getAnimations().length)).toBe(0);
  });

  for (const [route, selector] of [
    ['forms-switch', '.ui-choice__content'],
    ['overlays-popover', '.ui-popover__trigger'],
    ['status-feedback-notice', '.ui-notice__content'],
  ] as const) {
    test(`${route} reveals the translation without an extra line while expanding`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(`/?theme=light&lang=zh&fps=0#${route}`);
      const label = page.locator(`#${route} ${selector}`).first();
      await expect(label).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const sample = await label.evaluateHandle((element) => {
        const state = { lines: 0 };
        const measure = () => {
          const owner = element.closest('[data-neoverse-size-motion]');
          const resizing = owner?.getAnimations().some(({ effect }) => {
            return effect instanceof KeyframeEffect && effect.getKeyframes().some((k) => k.width);
          });
          if (!resizing) return;
          const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
          const range = document.createRange();
          for (let text = walker.nextNode(); text; text = walker.nextNode()) {
            if (!text.textContent?.trim()) continue;
            range.selectNodeContents(text);
            state.lines = Math.max(state.lines, range.getClientRects().length);
          }
          document.removeEventListener('neoverse-motion-start', measure);
        };
        document.addEventListener('neoverse-motion-start', measure);
        return state;
      });
      await englishToggle(page, testInfo.project.name === 'mobile').click();
      await expect.poll(async () => (await sample.jsonValue()).lines).toBe(1);
    });
  }

  test('narrow table actions stay on one line without animating every cell', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/react-fixture?theme=light&lang=en&contract-fixtures=1');
    const table = page.locator('[data-react-adapter="UiTable"]');
    await table.evaluate((element) => element.style.setProperty('width', '13rem'));
    await page.evaluate(() => document.fonts.ready);
    const action = table.getByRole('button');
    const label = action.locator('.ui-button__content');
    await expect(table.locator('td').first()).toHaveCSS('transition-duration', '0s');
    for (const name of ['Hide presence', 'Show presence']) {
      await expect(action).toHaveAccessibleName(name);
      const lines = await label.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getClientRects().length;
      });
      expect(lines).toBe(1);
      await action.click();
    }
  });

  test('late cards resize on a language switch but not streamed text', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/frame?theme=light&lang=en#foundation-motion-playground');
    const group = page.locator('[data-motion-theme-actions]');
    const result = await group.evaluate(async (root) => {
      const section = root.appendChild(document.createElement('section'));
      const card = section.appendChild(document.createElement('article'));
      card.setAttribute('data-neoverse-size-motion', '');
      card.style.cssText = 'width: 80px; height: 40px';
      await Promise.resolve();
      card.style.cssText = 'width: 120px; height: 60px';
      root.setAttribute('lang', 'zh');
      await Promise.resolve();
      const [run] = card.getAnimations();
      if (!(run?.effect instanceof KeyframeEffect)) throw new Error('No card resize');
      const sizes = run.effect.getKeyframes().map(({ width, height }) => `${width} ${height}`);
      card.append(' line');
      section.append(document.createElement('p'));
      await Promise.resolve();
      const retained = card.getAnimations()[0] === run;
      section.remove();
      await Promise.resolve();
      return { sizes, retained, released: run.playState === 'idle' };
    });
    expect(result.sizes).toEqual(['80px 40px', '120px 60px']);
    expect(result.retained).toBe(true);
    expect(result.released).toBe(true);
  });

  test('card height growth animates on the outer card without locking nested button labels', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/?theme=light&lang=en&fps=0#card-card');
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    const card = page.locator('#card-card .ui-card').first();
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute('data-neoverse-size-motion', '');

    const beforeHeight = await card.evaluate((node) => node.getBoundingClientRect().height);
    const labelCount = await card.locator('[data-neoverse-size-motion-label]').count();
    expect(labelCount).toBeGreaterThan(0);

    const frame = await card.evaluate(async (node) => {
      const description = node.querySelector('p');
      const label = node.querySelector('[data-neoverse-size-motion-label]');
      if (!description || !label) throw new Error('Card content missing');
      description.textContent = `${description.textContent ?? ''} `.repeat(6).trim();

      await Promise.resolve();
      const animation = node.getAnimations().find(({ effect }) => {
        return effect instanceof KeyframeEffect && effect.getKeyframes()[0]?.height;
      });
      if (!animation) throw new Error('Card height animation did not start');
      animation.pause();
      animation.currentTime = 24;
      const midHeight = node.getBoundingClientRect().height;
      const labelAnimations = label.getAnimations().length;
      const finished = animation.finished;
      animation.finish();
      await finished;
      return { midHeight, labelAnimations, settledHeight: node.getBoundingClientRect().height };
    });

    expect(frame.midHeight).toBeGreaterThan(beforeHeight);
    expect(frame.midHeight).toBeLessThan(frame.settledHeight);
    expect(frame.labelAnimations).toBe(0);
    await expect.poll(() => card.evaluate((node) => node.getAnimations().length)).toBe(0);
  });

  test('UiTerminalSurface keeps root opt-out during transcript append while animating expand', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/frame?theme=light&lang=en#terminal-composition');
    const terminal = page.locator('.ui-terminal-surface').first();
    const body = terminal.locator(':scope > .ui-terminal-surface__body');
    const prompt = terminal.locator('.ui-terminal-prompt__editor');
    const expand = terminal.locator('[data-window-action="maximize"]');

    await expect(terminal).not.toHaveAttribute('data-neoverse-size-motion', '');
    await prompt.fill('echo size-motion-check');
    await prompt.press('Enter');
    await expect(terminal.locator('.ui-terminal-echo__text').last()).toHaveText(
      'echo size-motion-check',
    );
    expect(await terminal.evaluate((node) => node.getAnimations().length)).toBe(0);
    expect(await body.evaluate((node) => node.getAnimations().length)).toBe(0);

    await expand.click();
    await expect(terminal).toHaveAttribute('data-maximized', 'true');
    await expect.poll(() => body.evaluate((node) => node.getAnimations().length)).toBe(0);
  });
});
