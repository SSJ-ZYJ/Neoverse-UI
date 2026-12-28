import { expect, test } from '../../support/e2e';

for (const [framework, app, schema] of [
  [
    'Vue',
    '/frame?theme=light&lang=en#layout-app-shell',
    '/frame?theme=light&lang=en#layout-schema',
  ],
  [
    'React',
    '/react-fixture?theme=light&contract-fixtures=1',
    '/react-fixture?theme=light&contract-fixtures=1',
  ],
] as const) {
  for (const [pageName, url, demo, toggle, stageSelector] of [
    [
      'application shell',
      app,
      '[data-contract-app-shell]',
      '[data-shell-preset]',
      '.ui-app-shell__body',
    ],
    [
      'JSON layout',
      schema,
      '[data-contract-layout-schema]',
      '[data-schema-preset]',
      '[data-schema-node="chapters"]',
    ],
  ] as const) {
    test(`${framework} ${pageName} moves live cards without overlapping or clipping their shadows`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      const region = page.locator(demo);
      const stage = region.locator(stageSelector);
      const button = region.locator(toggle);
      await expect(button).toBeVisible();

      const measure = () =>
        stage.evaluate((element) =>
          [...element.children].map((item) => {
            const { x, y, width, height } = item.getBoundingClientRect();
            const origin = element.getBoundingClientRect();
            return { x: x - origin.left, y: y - origin.top, width, height };
          }),
        );
      const original = await measure();
      await stage.evaluate((element) => {
        for (const node of [element, ...element.children]) {
          const animate = node.animate.bind(node);
          node.animate = (frames, options) => {
            const effect = animate(frames, options);
            effect.pause();
            effect.currentTime = 0;
            return effect;
          };
        }
      });
      const position = async (fraction: number) =>
        stage.evaluate((element, progress) => {
          for (const effect of element.getAnimations({ subtree: true })) {
            const duration = Number(effect.effect?.getTiming().duration);
            if (effect.playState === 'paused' && duration > 0)
              effect.currentTime = duration * progress;
          }
          const boxes = [...element.children].map((item) => {
            const { x, y, width, height } = item.getBoundingClientRect();
            const origin = element.getBoundingClientRect();
            return { x: x - origin.left, y: y - origin.top, width, height };
          });
          const intersect = boxes.some((a, i) =>
            boxes.some(
              (b, j) =>
                i < j &&
                Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 1 &&
                Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 1,
            ),
          );
          const unclipped =
            getComputedStyle(element).overflowY === 'visible' &&
            getComputedStyle(element.parentElement ?? element).overflowY === 'visible';
          return { boxes, intersect, unclipped };
        }, fraction);
      const running = () =>
        stage.evaluate(
          (element) =>
            element
              .getAnimations({ subtree: true })
              .filter((effect) => effect.playState === 'paused').length,
        );
      const flip = () => button.evaluate((control: HTMLButtonElement) => control.click());
      const near = (actual: typeof original, expected: typeof original) => {
        expect(actual).toHaveLength(expected.length);
        for (const [index, box] of actual.entries()) {
          const target = expected[index];
          if (!target) throw new Error('Missing matching card');
          for (const delta of [
            box.x - target.x,
            box.y - target.y,
            box.width - target.width,
            box.height - target.height,
          ])
            expect(Math.abs(delta)).toBeLessThanOrEqual(2);
        }
      };

      await flip();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(running).toBe(original.length + 1);
      near((await position(0)).boxes, original);
      const turnsWhileMoving = await stage.evaluate((element) => {
        const frames = element.lastElementChild?.getAnimations()[0]?.effect;
        if (!(frames instanceof KeyframeEffect)) return false;
        const points = frames.getKeyframes().map((frame) => ({
          x: Number.parseFloat(String(frame.left)),
          y: Number.parseFloat(String(frame.top)),
        }));
        const first = points[0];
        const last = points.at(-1);
        if (!first || !last) return false;
        return points.some(
          (point) =>
            point.x > Math.min(first.x, last.x) + 1 &&
            point.x < Math.max(first.x, last.x) - 1 &&
            point.y > Math.min(first.y, last.y) + 1 &&
            point.y < Math.max(first.y, last.y) - 1,
        );
      });
      expect(turnsWhileMoving).toBe(true);
      for (const progress of [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 1]) {
        const frame = await position(progress);
        expect(frame).toMatchObject({ intersect: false, unclipped: true });
      }
      const end = (await position(1)).boxes;
      const middle = (await position(0.22)).boxes;
      if (!middle[1] || !original[1] || !end[1]) throw new Error('Missing moving card');
      expect(middle[1].y).toBeGreaterThan(original[1].y + 2);
      expect(middle[1].y).toBeLessThan(end[1].y - 2);

      await flip();
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      await expect.poll(running).toBe(original.length + 1);
      near((await position(0)).boxes, middle);
      expect(await position(0.35)).toMatchObject({ intersect: false, unclipped: true });
      near((await position(1)).boxes, original);
      await page.setViewportSize({ width: 390, height: 850 });
      await expect.poll(running).toBe(0);

      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 1440, height: 1000 });
      await button.focus();
      await page.keyboard.press('Space');
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(running).toBe(0);
      await expect(button).toBeFocused();
    });
  }
}

test('Vue layout primitives and split pane animate discrete option changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 1000 });

  await page.goto('/frame?theme=light&lang=en#layout-primitives', {
    waitUntil: 'domcontentloaded',
  });
  const sandbox = page.locator('[data-contract-layout-sandbox]');
  const sandboxGrid = sandbox.locator('[data-contract-layout-span-grid]');
  await expect(sandboxGrid).toBeVisible();
  await sandboxGrid.evaluate((element) => {
    for (const node of [element, ...element.children]) {
      const animate = node.animate.bind(node);
      node.animate = (frames, options) => {
        const effect = animate(frames, options);
        effect.pause();
        effect.currentTime = 0;
        return effect;
      };
    }
  });
  await sandbox.locator('[data-contract-layout-span-control] [role="radio"]').nth(2).click();
  await expect
    .poll(() =>
      sandboxGrid.evaluate(
        (element) =>
          element.getAnimations({ subtree: true }).filter((effect) => effect.playState === 'paused')
            .length,
      ),
    )
    .toBeGreaterThan(0);

  await page.goto('/frame?theme=light&lang=en#layout-split-pane', {
    waitUntil: 'domcontentloaded',
  });
  const example = page.locator('[data-contract-split-pane]');
  const split = example.locator('.ui-split-pane');
  await expect(split).toBeVisible();
  await split.evaluate((element) => {
    for (const node of [element, ...element.children]) {
      const animate = node.animate.bind(node);
      node.animate = (frames, options) => {
        const effect = animate(frames, options);
        effect.pause();
        effect.currentTime = 0;
        return effect;
      };
    }
  });
  await example.locator('[data-contract-split-orientation] [role="radio"]').nth(1).click();
  await expect
    .poll(() =>
      split.evaluate(
        (element) =>
          element.getAnimations({ subtree: true }).filter((effect) => effect.playState === 'paused')
            .length,
      ),
    )
    .toBeGreaterThan(0);
});
