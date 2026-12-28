import { expect, test } from '@playwright/test';

for (const fixture of [
  { framework: 'Vue', path: '/frame?theme=light&lang=en#layout-app-shell' },
  { framework: 'React', path: '/react-fixture?theme=light&lang=en&contract-fixtures=1' },
]) {
  test(`${fixture.framework} page regions reflow without resetting a focused draft`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 980 });
    await page.goto(fixture.path, { waitUntil: 'domcontentloaded' });
    const shell = page.locator('[data-contract-app-shell]');
    const draft = shell.getByRole('textbox', { name: 'Task name' });
    await expect(draft).toBeVisible({ timeout: 15_000 });
    await draft.fill('Review layout');
    await draft.focus();
    const node = await draft.elementHandle();

    for (const width of [320, 1023, 1024, 1025, 1279, 1280, 1281, 2560]) {
      await page.setViewportSize({ width, height: 980 });
      const viewport = await page.evaluate(() => [
        matchMedia('(min-width: 64rem)').matches,
        matchMedia('(min-width: 80rem)').matches,
      ]);
      const placement = await shell.evaluate((el) => {
        const body = el.querySelector('.ui-app-shell__body');
        if (!body) throw new Error('Missing shell body');
        const [start, main, end] = Array.from(body.children, (child) =>
          child.getBoundingClientRect(),
        );
        if (!start || !main || !end) throw new Error('Expected three regions in source order');
        return {
          left: main.left > start.left,
          right: end.left > main.left,
          fits: body.scrollWidth <= body.clientWidth + 1,
          animations: el.getAnimations().length + body.getAnimations().length,
          toolbarGap:
            body.getBoundingClientRect().top -
            (el.querySelector('.layout-demo-toolbar')?.getBoundingClientRect().bottom ?? 0),
          toolbarFits:
            (el.querySelector('.layout-demo-toolbar')?.scrollWidth ?? 0) <=
            (el.querySelector('.layout-demo-toolbar')?.clientWidth ?? 0) + 1,
        };
      });
      expect(placement).toMatchObject({
        left: viewport[0],
        right: viewport[1],
        fits: true,
        animations: 0,
        toolbarFits: true,
      });
      expect(placement.toolbarGap).toBeGreaterThanOrEqual(12);
      await expect(draft).toHaveValue('Review layout');
      await expect(draft).toBeFocused();
    }
    expect(await node?.evaluate((el) => el === document.activeElement)).toBe(true);
    await shell.getByRole('link', { name: 'Overview' }).focus();
    await page.keyboard.press('Tab');
    await expect(draft).toBeFocused();

    await page.setViewportSize({ width: 1440, height: 980 });
    const stack = shell.getByRole('button', { name: 'Stack side regions' });
    await stack.evaluate((button) => (button as HTMLButtonElement).click());
    await expect(stack).toHaveAttribute('aria-pressed', 'true');
    const semanticOrder = await shell.evaluate((root) => {
      const regions = Array.from(root.querySelector('.ui-app-shell__body')?.children ?? []);
      return regions.map((el) => Math.round(el.getBoundingClientRect().top));
    });
    expect(semanticOrder).toHaveLength(3);
    const [sidebarTop, contentTop, asideTop] = semanticOrder;
    if (sidebarTop === undefined || contentTop === undefined || asideTop === undefined)
      throw new Error('Missing shell regions after stacking');
    expect(sidebarTop).toBeLessThan(contentTop);
    expect(contentTop).toBeLessThan(asideTop);
    await expect(draft).toHaveValue('Review layout');
    await expect(draft).toBeFocused();
    expect(await node?.evaluate((el) => el === document.activeElement)).toBe(true);
    await stack.evaluate((button) => (button as HTMLButtonElement).click());
    await expect(stack).toHaveAttribute('aria-pressed', 'false');
    const parallel = await shell.evaluate((root) => {
      const rects = Array.from(
        root.querySelector('.ui-app-shell__body')?.children ?? [],
        (el) => el.getBoundingClientRect().left,
      );
      const [start, main, end] = rects;
      if (start === undefined || main === undefined || end === undefined) return false;
      return start < main && main < end;
    });
    expect(parallel).toBe(true);
  });
}

test('release board keeps a clear animation lane, including mid-flight reversal', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const stage = page.locator('[data-contract-layout-motion]');
  const toggle = page.locator('[data-contract-layout-motion-toggle]');

  for (const width of [1594, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/frame?theme=light&lang=en#layout-reflow', {
      waitUntil: 'domcontentloaded',
    });
    await expect(toggle).toBeVisible();
    await expect(page.locator('[data-contract-app-shell]')).toHaveCount(0);

    const observed = await stage.evaluate(async (root) => {
      const trigger = document.querySelector<HTMLButtonElement>(
        '[data-contract-layout-motion-toggle]',
      );
      const card = root.querySelector('[data-contract-reflow-item]');
      const headers = [...root.querySelectorAll('[data-contract-static-lane]')];
      if (!trigger || !card || headers.length !== 2) throw new Error('Missing release board');
      const settleCommit = async () => {
        // Vue commits and reconciles in microtasks. On a busy WebKit runner,
        // the next paint may arrive after the whole motion has finished.
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
        // Include any toolbar wrap caused by the new label, even when its
        // width animation would otherwise stay at time zero during sampling.
        for (const motion of trigger.getAnimations({ subtree: true })) motion.finish();
      };
      const distance = (a: DOMRect, b: DOMRect) => Math.hypot(a.left - b.left, a.top - b.top);
      const collided = (a: DOMRect, b: DOMRect) =>
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const initial = card.getBoundingClientRect();
      const ownerHeight = root.getBoundingClientRect().height;
      let clear = true;
      const sample = () => {
        const box = card?.getBoundingClientRect();
        const bounds = root.getBoundingClientRect();
        if (!box) throw new Error('Missing release ticket');
        clear &&=
          box.left >= bounds.left - 1 &&
          box.right <= bounds.right + 1 &&
          box.top >= bounds.top - 1 &&
          box.bottom <= bounds.bottom + 1 &&
          Math.abs(bounds.height - ownerHeight) <= 1 &&
          headers.every((h) => !collided(h.getBoundingClientRect(), box)) &&
          !collided(trigger.getBoundingClientRect(), box);
      };
      trigger.click();
      await settleCommit();

      const [forward] = card.getAnimations();
      if (!forward?.effect) throw new Error('Missing opt-in motion');
      forward.pause();
      const duration = Number(forward.effect.getTiming().duration);
      for (const progress of [0, 0.15, 0.3, 0.5, 0.65, 0.8, 1, 0.5]) {
        forward.currentTime = duration * progress;
        sample();
      }
      const halfway = card.getBoundingClientRect();
      trigger.click();
      await settleCommit();
      const [reverse] = card.getAnimations();
      if (!reverse?.effect) throw new Error('Missing reversal motion');
      reverse.pause();
      reverse.currentTime = 0;
      const jump = distance(halfway, card.getBoundingClientRect());
      const reverseDuration = Number(reverse.effect.getTiming().duration);
      for (const progress of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
        reverse.currentTime = reverseDuration * progress;
        sample();
      }
      return {
        clear,
        travel: distance(initial, halfway),
        jump,
        end: distance(initial, card.getBoundingClientRect()),
        ownAnimation: root.getAnimations().length,
        staticMotions: headers.flatMap((node) => node.getAnimations()).length,
        retained: root.querySelector('[data-contract-reflow-item]') === card,
        released: forward.playState === 'idle',
      };
    });
    expect(observed.clear).toBe(true);
    expect(observed.travel).toBeGreaterThan(5);
    expect(observed.jump).toBeLessThanOrEqual(2);
    expect(observed.end).toBeLessThanOrEqual(1);
    expect(observed.ownAnimation).toBe(0);
    expect(observed.staticMotions).toBe(0);
    expect(observed.retained).toBe(true);
    expect(observed.released).toBe(true);
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(stage).toHaveAttribute('data-review', 'true');
  expect(await stage.evaluate((root) => root.getAnimations({ subtree: true }).length)).toBe(0);
  await page.setViewportSize({ width: 390, height: 850 });
  expect(await stage.evaluate((root) => root.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(toggle).toBeFocused();
});
