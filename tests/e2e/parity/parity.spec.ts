import type { Page } from '@playwright/test';
import matrix from '../../../contracts/component-matrix.json' with { type: 'json' };
import { adapters, expect, formValues, test } from '../../support/e2e';
import { expectEditingCaret, observeLayoutMotion } from '../../support/motion';

const runtimeAdapters = matrix.components
  .filter((component) => component.runtime === 'validated')
  .map((component) => component.name)
  .sort();

const storedTheme = (page: Page) =>
  page.evaluate(() => {
    const raw = window.localStorage.getItem('neoverse-design-lab.preferences');
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || !('theme' in parsed)) return null;
    return (parsed as { theme: unknown }).theme;
  });

test.describe('parity', () => {
  for (const adapter of adapters) {
    test(`${adapter.name}: email caret and native validation`, async ({ page }) => {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-text-contract-form]');
      const email = form.locator('input[type="email"]');
      const prefix = form.locator('.ui-input-caret__prefix');
      await email.click();
      await expectEditingCaret(email);
      await email.fill('alice');
      expect(await email.evaluate((n: HTMLInputElement) => n.validity.typeMismatch)).toBe(true);
      await email.fill('bob@example.org');
      await email.fill('alice@example.org');
      await expect(prefix).toHaveText('alice@example.org');
      await email.press('Home');
      await email.press('ArrowRight');
      await expect(prefix).toHaveText('a');
      await email.press('Shift+ArrowRight');
      await expect(prefix).toHaveCount(0);
      await email.press('x');
      await expect(prefix).toHaveText('ax');
      await email.press('End');
      await expect(prefix).toHaveText('axice@example.org');
      expect(await formValues(form)).toHaveProperty('email', 'axice@example.org');
      await expectEditingCaret(email);
    });

    test(`${adapter.name}: a password caret tracks native mask positions without exposing text`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-text-contract-form]');
      const input = form.locator('input[type="password"]');
      const mirror = form.locator('.ui-input-caret');
      const sample = 'Test-e\u0301-\u{1d538}-1234';
      await input.click();
      await expectEditingCaret(input);
      await input.fill(sample);
      await expect(mirror).toHaveText(/^[\u2022\u25cf]+$/);
      await input.press('ArrowLeft');
      await expect(input).toHaveValue(sample);
      // Hit-test the painted bar against the browser's native masked text.
      const atInsertionPoint = () =>
        input.evaluate((node: HTMLInputElement) => {
          const glyph = node.parentElement?.querySelector('.ui-input-caret__glyph');
          if (!glyph) return false;
          const box = glyph.getBoundingClientRect();
          const hit = document.caretPositionFromPoint(box.left, box.top + box.height / 2);
          return hit?.offsetNode === node && hit.offset === node.selectionStart;
        });
      await expect.poll(atInsertionPoint).toBe(true);
      await input.dispatchEvent('compositionstart');
      await expect(mirror).toHaveCount(0);
      await input.dispatchEvent('compositionend');
      await expect(mirror).toHaveText(/^[\u2022\u25cf]+$/);
      await input.fill('W'.repeat(256));
      await expect.poll(() => input.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
      await expect.poll(atInsertionPoint).toBe(true);
      await expect(mirror).toHaveText(/^[\u2022\u25cf]+$/);
      await input.selectText();
      await expect(mirror).toHaveCount(0);
      await input.press('End');
      await expectEditingCaret(input);
      await input.blur();
      await expect(mirror).toHaveCount(0);
    });
  }

  for (const theme of ['light', 'dark'] as const) {
    test(`every React adapter renders inside the ${theme} theme`, {
      tag: '@desktop-baseline',
    }, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(`/react-fixture?theme=${theme}&lang=zh&contract-fixtures=1`);

      await expect(page.locator('[data-react-parity-fixture]')).toBeVisible();
      // The static gate checks JSX ownership; the rendered list also catches
      // missing branches, duplicated mounts and dropped consumer attributes.
      await expect
        .poll(() =>
          page
            .locator('[data-react-adapter]')
            .evaluateAll((nodes) =>
              nodes.map((node) => node.getAttribute('data-react-adapter')).sort(),
            ),
        )
        .toEqual(runtimeAdapters);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(
        page.locator('[data-react-adapter="UiStepFlow"] [aria-current="step"]'),
      ).toHaveCount(1);
      const navigation = page.getByRole('button', { name: '首页', exact: true }).filter({
        has: page.locator('[data-contract-navigation-suffix]'),
      });
      await expect(navigation.locator('[data-contract-navigation-suffix]')).toHaveText('· 01');
      await expect(navigation.locator('[data-contract-navigation-decoration]')).toBeVisible();
      const notice = page.locator('[data-react-adapter="UiNotice"]');
      await expect(notice).toHaveJSProperty('tagName', 'ARTICLE');
      await expect(notice.getByRole('button')).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test('React calendar Home and End follow the displayed week', async ({ page }) => {
    await page.goto('/react-fixture?contract-fixtures=1');
    const field = page.locator('[data-react-adapter="UiDatePicker"]').getByRole('button', {
      expanded: false,
    });
    await field.press('ArrowDown');
    const calendar = page.getByRole('dialog').filter({ has: page.getByRole('columnheader') });
    await expect(calendar.getByRole('columnheader').first()).toHaveText('Fri');
    const selected = calendar.getByRole('button', { pressed: true });
    await expect(selected).toBeFocused();
    const selectedWeek = calendar
      .getByRole('row')
      .filter({ has: page.getByRole('button', { pressed: true }) })
      .getByRole('button');
    await expect(selectedWeek.first()).toHaveText('13');
    await expect(selectedWeek.last()).toHaveText('19');
    await page.keyboard.press('Home');
    await expect(selectedWeek.first()).toBeFocused();
    await page.keyboard.press('End');
    await expect(selectedWeek.last()).toBeFocused();
  });

  test('the explicit theme query wins over the system preference', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.goto('/react-fixture?theme=light&lang=en');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.goto('/react-fixture?theme=dark&lang=en');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('the fixture follows the system theme when no selection exists', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await page.goto('/react-fixture?lang=en');
    await expect(page.locator('html')).not.toHaveAttribute('data-theme');

    await page.emulateMedia({ colorScheme: 'dark' });
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme))
      .toBe('dark');
    await expect(page.locator('html')).not.toHaveAttribute('data-theme');
  });

  test('the theme control stores the shared preference without touching the URL', async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await page.goto('/react-fixture?lang=en');
    const control = page.getByRole('radiogroup', { name: 'Playground theme' });

    await expect(control.getByRole('radio')).toHaveCount(3);
    const dark = control.getByRole('radio', { name: 'Dark', exact: true });
    await expect(dark.locator('svg')).toBeVisible();
    await expect(dark).toHaveText('');
    await dark.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect.poll(() => storedTheme(page)).toBe('dark');
    expect(new URL(page.url()).searchParams.has('theme')).toBe(false);

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.goto('/playground?lang=en');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const toolbar = page.getByRole('banner');
    if (testInfo.project.use.hasTouch) {
      await expect(
        toolbar.getByRole('button', { name: /Cycle theme/ }).locator('svg'),
      ).toBeVisible();
    } else {
      const options = toolbar
        .getByRole('radiogroup', { name: 'Playground theme' })
        .getByRole('radio');
      await expect(options).toHaveCount(3);
      for (const option of await options.all()) {
        await expect(option.locator('svg')).toBeVisible();
        await expect(option).toHaveText('');
      }
    }

    await page.goto('/react-fixture?lang=en');
    const system = control.getByRole('radio', { name: 'System', exact: true });
    await expect(system.locator('svg')).toBeVisible();
    await system.click();
    await expect(system).toBeChecked();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme');
    await expect.poll(() => storedTheme(page)).toBe('system');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme))
      .toBe('dark');
  });

  test('Vue and React expose the same control names and roles', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    for (const adapter of adapters) {
      await page.goto(adapter.url('light'));
      const form = page.locator('[data-contract-form]');
      await expect(
        form.getByRole('checkbox', { name: 'Notifications', exact: true }),
      ).toBeVisible();
      await expect(
        form.getByRole('switch', { name: 'Synchronization', exact: true }),
      ).toBeVisible();
      const channel = form.getByRole('radiogroup', { name: 'Channel', exact: true });
      await expect(channel).toBeVisible();
      await expect(channel.getByRole('radio')).toHaveCount(3);
    }
  });
});

for (const adapter of adapters) {
  test(`${adapter.name}: review counts keep their proportions and order across chart views`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(adapter.url('light', 'data-display-distribution'));
    const chart = page.locator('dl[data-contract-reviews]');
    const total = chart.locator('.ui-distribution__total');
    const items = chart.locator('.ui-distribution__item');
    const switchView = page.locator('[data-contract-review-view]');
    const toggleCounts = page.locator('[data-contract-review-counts]');
    await expect(total.locator('dd')).toHaveText('12');
    await expect(chart).toHaveAttribute('aria-label', await total.locator('dt').innerText());
    const labels = await items.locator('dt').allTextContents();
    const counts = ['6', '2', '4', '0'];
    await expect(items.locator('dd')).toHaveText(counts);
    const portions = await chart.locator('svg circle').evaluateAll((segments) =>
      segments.map((segment) => {
        const length = (segment as SVGCircleElement).pathLength.baseVal;
        const style = getComputedStyle(segment);
        return [
          (0 - Number.parseFloat(style.strokeDashoffset)) / length,
          Number.parseFloat(style.strokeDasharray) / length,
        ];
      }),
    );
    expect(portions).toEqual([
      [0, 1 / 2],
      [1 / 2, 1 / 6],
      [2 / 3, 1 / 3],
    ]);
    const ring = await total.boundingBox();
    const first = await items.first().boundingBox();
    if (!ring || !first) throw new Error('Missing review chart geometry');
    const wide = await chart.evaluate((node) => node.clientWidth >= 24 * 16);
    if (wide) expect(first.x).toBeGreaterThan(ring.x + ring.width);
    else expect(first.y).toBeGreaterThan(ring.y + ring.height);

    await switchView.click();
    await expect(items.locator('dt')).toHaveText(labels);
    await expect(items.locator('dd')).toHaveText(counts);
    const fillPercentages = () =>
      chart.locator('.ui-progress__track').evaluateAll((tracks) =>
        tracks.map((track) => {
          const fill = track.querySelector('.ui-progress__fill');
          if (!fill) throw new Error('A review bar has no fill');
          return Math.round(
            (100 * fill.getBoundingClientRect().width) / track.getBoundingClientRect().width,
          );
        }),
      );
    await expect.poll(fillPercentages).toEqual([100, 33, 67, 0]);
    await toggleCounts.click();
    await expect.poll(fillPercentages).toEqual([0, 0, 0, 0]);
    await switchView.click();
    await expect(total.locator('dd')).toHaveText('0');
    await expect(items.locator('dd')).toHaveText(['0', '0', '0', '0']);
    await expect(chart.locator('svg circle')).toHaveCount(1);
    await expect(chart.locator('svg circle')).toHaveCSS('stroke-dasharray', 'none');
    await toggleCounts.click();
    await expect(total.locator('dd')).toHaveText('12');
  });

  test(`${adapter.name}: profile actions remain independent as the container switches layout`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(adapter.url('light', 'data-display-profile-card'));
    const scope = page.locator('[data-contract-profile-scope]');
    const card = scope.locator('section[data-contract-profile]');
    const heading = card.getByRole('heading', { level: 2 });
    const follow = card.locator('[data-contract-profile-action="follow"]');
    const mute = card.locator('[data-contract-profile-action="mute"]');
    await expect(heading).toBeVisible();
    await expect(card).toHaveAccessibleName(await heading.innerText());
    await expect(card.getByRole('button')).toHaveCount(2);
    await heading.click();
    await expect(follow).toHaveAttribute('aria-pressed', 'false');
    await expect(mute).toHaveAttribute('aria-pressed', 'false');
    const gutter = await follow.evaluate((button) => {
      const bounds = button.getBoundingClientRect();
      const owner = button.closest('section');
      if (!owner) throw new Error('Missing profile region');
      return { x: 4, y: bounds.top + bounds.height / 2 - owner.getBoundingClientRect().top };
    });
    await card.click({ position: gutter });
    await expect(follow).toHaveAttribute('aria-pressed', 'false');
    await expect(mute).toHaveAttribute('aria-pressed', 'false');
    await follow.click();
    await expect(follow).toHaveAttribute('aria-pressed', 'true');
    await expect(mute).toHaveAttribute('aria-pressed', 'false');
    await follow.focus();
    await page.keyboard.press('Tab');
    await expect(mute).toBeFocused();
    await page.keyboard.press('Space');
    await expect(mute).toHaveAttribute('aria-pressed', 'true');
    await expect(follow).toHaveAttribute('aria-pressed', 'true');

    const layout = async (width: string) => {
      await scope.evaluate((node, size) => node.style.setProperty('inline-size', size), width);
      return card.evaluate((node) => {
        const avatar = node.querySelector('.ui-profile-avatar')?.getBoundingClientRect();
        const name = node.querySelector('h2')?.getBoundingClientRect();
        if (!avatar || !name) throw new Error('Missing profile identity');
        return {
          row: name.left > avatar.right,
          stacked: name.top > avatar.bottom,
          centerOffset: Math.abs(name.left + name.width / 2 - avatar.left - avatar.width / 2),
          size: avatar.width,
          overflow: node.scrollWidth - node.clientWidth,
        };
      });
    };
    const row = await layout('895px');
    expect(row.row).toBe(true);
    const portrait = await layout('896px');
    expect(portrait.stacked).toBe(true);
    expect(portrait.centerOffset).toBeLessThan(1);
    expect(portrait.size).toBeGreaterThan(row.size);
    expect((await layout('16rem')).overflow).toBeLessThanOrEqual(1);
    await expect(mute).toBeFocused();
    await expect(mute).toHaveAttribute('aria-pressed', 'true');
  });

  test(`${adapter.name}: release details wrap a full revision without widening its action`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(adapter.url('light', 'data-display-detail-list'));
    const list = page.locator('dl[data-contract-release]');
    const heading = page.locator('section:has(> [data-contract-release]) > h2');
    await expect(heading).toBeVisible();
    await expect(list).toHaveAttribute('aria-label', await heading.innerText());
    const icon = heading.locator('svg');
    await expect(icon).toBeVisible();
    const plate = await icon.evaluate((node) => {
      const style = getComputedStyle(node);
      const bounds = node.getBoundingClientRect();
      return {
        padding: Number.parseFloat(style.paddingLeft),
        width: bounds.width,
        height: bounds.height,
      };
    });
    expect(plate.padding).toBeGreaterThan(0);
    expect(plate.width).toBeCloseTo(plate.height, 0);
    await expect(list.locator(':scope > div > dt + dd')).toHaveCount(3);
    const button = list.getByRole('button');
    const revision = list.locator('code');
    await list.locator('dt').last().click();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await revision.click();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    const shortened = await revision.innerText();
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(revision).toHaveText(/^[a-f0-9]{40}$/);
    expect((await revision.innerText()).slice(0, 7)).toBe(shortened);
    await list.evaluate((node) => node.style.setProperty('inline-size', '16rem'));
    expect(await list.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(
      1,
    );
    expect(await revision.evaluate((node) => node.getClientRects().length)).toBeGreaterThan(1);
    await revision.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await button.press('Enter');
    await expect(revision).toHaveText(shortened);
  });

  test(`${adapter.name}: strict number drafts survive blur until corrected or reset`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto(adapter.url('light', 'forms-number-input'));
    const field = page.locator('[data-contract-number]');
    const input = field.getByRole('spinbutton');
    const output = field.locator('output');
    const reset = field.locator('[data-contract-number-reset]');

    for (const raw of ['', '-1', '7.5', '1e1', '25']) {
      await input.fill(raw);
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      await expect(output).not.toHaveText(/^\d+$/);
      await input.press('Enter');
      await input.blur();
      await expect(input).toHaveValue(raw);
    }
    await reset.click();
    await expect(input).toHaveValue('3');
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
    await input.fill('03');
    await input.blur();
    await expect(input).toHaveValue('03');
    await expect(output).toHaveText('3');
    await reset.click();
    await expect(input).toHaveValue('3');

    await input.fill('23');
    await input.press('ArrowUp');
    await expect(input).toHaveValue('24');
    await expect(output).toHaveText('24');
    await input.press('ArrowUp');
    await expect(input).toHaveValue('24');
    await field.getByRole('button').nth(1).click();
    await expect(input).toHaveValue('23');
    await expect(input).toBeFocused();
  });

  test(`${adapter.name}: stretched segments fill the row equally without changing default sizing`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(adapter.url('light', 'controls'));
    const group = page.locator('[data-segmented-example="stretch"]');
    const natural = page.locator(
      adapter.name === 'Vue'
        ? '#controls-segmented-control [data-contract-state="default"] [role="radiogroup"]'
        : '[data-react-adapter="UiSegmentedControl"]',
    );
    await expect(group).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const widthSpread = (control: typeof group) =>
      control.getByRole('radio').evaluateAll((radios) => {
        const widths = radios.map((radio) => radio.getBoundingClientRect().width);
        return Math.max(...widths) - Math.min(...widths);
      });
    expect(await widthSpread(natural)).toBeGreaterThan(1);
    expect(await widthSpread(group)).toBeLessThan(0.1);
    const insets = await group.evaluate((root) => {
      const parent = root.parentElement;
      const options = root.querySelectorAll('[role="radio"]');
      const first = options[0];
      const last = options[options.length - 1];
      if (!parent || !first || !last) throw new Error('Missing segmented control layout');
      const style = getComputedStyle(root);
      const bounds = root.getBoundingClientRect();
      const left = Number.parseFloat(style.borderLeftWidth) + Number.parseFloat(style.paddingLeft);
      const right =
        Number.parseFloat(style.borderRightWidth) + Number.parseFloat(style.paddingRight);
      return [
        parent.clientWidth - bounds.width,
        first.getBoundingClientRect().left - bounds.left - left,
        bounds.right - last.getBoundingClientRect().right - right,
      ];
    });
    for (const inset of insets) expect(Math.abs(inset)).toBeLessThan(1);
    const last = group.getByRole('radio').last();
    await last.click();
    await expect(last).toBeChecked();
    const thumb = group.locator('.ui-segmented-control__slider');
    await expect
      .poll(async () => {
        const active = await last.boundingBox();
        const plate = await thumb.boundingBox();
        if (!active || !plate) throw new Error('Missing segmented control selection');
        return Math.max(Math.abs(plate.x - active.x), Math.abs(plate.width - active.width));
      })
      .toBeLessThan(1);
  });

  test(`${adapter.name}: sorting keeps a row in motion and leaves the page controls clickable`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const vue = adapter.name === 'Vue';
    const specimen = '#data-display-data-table';
    await page.goto(vue ? `/playground?theme=light&lang=en${specimen}` : adapter.url('light'));
    const table = page.locator(vue ? specimen : '[data-react-adapter="UiDataTable"]');
    const row = table.locator('tbody tr').filter({ hasText: 'Grace Hopper' });
    const moved = await observeLayoutMotion(row, 'transform');
    await table.getByRole('button', { name: 'Role' }).click();
    await expect(row).toBeVisible();
    const positions = await moved.jsonValue();
    expect(positions).toHaveLength(3);
    expect(new Set(positions).size).toBe(3);
    const next = table.getByRole('button', { name: 'Next page' });
    await next.click();
    await expect(next).toBeDisabled();
    await expect(row).toHaveCount(0);
    await table.getByRole('button', { name: 'Previous page' }).click();
    await expect(row).toBeVisible();
  });

  test(`${adapter.name}: reversing a month step keeps one focused day without committing the date`, {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(adapter.name === 'Vue' ? '/?lang=en#forms-date-picker' : adapter.url('light'));
    const picker = page.locator(
      adapter.name === 'Vue' ? '#forms-date-picker' : '[data-react-adapter="UiDatePicker"]',
    );
    const field = picker.locator('.ui-date-picker__field');
    await field.press('ArrowDown');
    const calendar = page.getByRole('dialog').filter({ has: page.getByRole('columnheader') });
    await expect(calendar.getByRole('button', { pressed: true })).toBeFocused();
    const grid = calendar.getByRole('table');
    // Read the incoming day positions as each change commits, before rapid reversals cancel them.
    const steps = await grid.evaluateHandle((table) => {
      const directions: number[] = [];
      const changes = new MutationObserver(() => {
        const days = table.querySelector('tbody');
        if (!days) return;
        const left = days.getBoundingClientRect().left - table.getBoundingClientRect().left;
        directions.push(Math.abs(left) < 1 ? 0 : Math.sign(left));
      });
      changes.observe(table, { childList: true });
      return directions;
    });
    const active = grid.locator('button[tabindex="0"]');
    await page.keyboard.press('PageDown');
    await expect(active).toBeFocused();
    await expect(active).toHaveAttribute('id', /-2026-12-15$/);
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(active).toBeFocused();
    await expect(active).toHaveAttribute('id', /-2026-12-01$/);
    await page.keyboard.press('ArrowLeft');
    await expect(active).toBeFocused();
    await expect(active).toHaveAttribute('id', /-2026-11-30$/);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('PageUp');
    await expect(active).toBeFocused();
    await expect(active).toHaveAttribute('id', /-2026-11-01$/);
    const navigation = calendar.locator('.ui-date-picker__nav');
    await navigation.last().press('Enter');
    await expect(active).toBeFocused();
    await navigation.first().press('Enter');
    await expect(active).toBeFocused();
    expect(await steps.jsonValue()).toEqual([1, -1, 1, -1, 1, -1]);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.keyboard.press('ArrowLeft');
    await expect(active).toBeFocused();
    await expect(active).toHaveAttribute('id', /-2026-10-31$/);
    expect(await steps.jsonValue()).toEqual([1, -1, 1, -1, 1, -1, 0]);
    await expect(picker.locator('input[type="hidden"]')).toHaveValue('2026-11-15');
    await page.keyboard.press('Escape');
    await expect(field).toBeFocused();
  });

  async function openCalendar(page: Page, hasTouch: boolean) {
    const vue = adapter.name === 'Vue';
    await page.goto(vue ? '/playground?lang=en#forms-date-picker' : adapter.url('light'));
    const picker = page.locator(vue ? '#forms-date-picker' : '[data-react-adapter="UiDatePicker"]');
    const field = picker.getByRole('button', { name: vue ? 'Start date' : 'Fixture date' });
    const submitted = picker.locator('input[type="hidden"]');
    const press = async (target: typeof field) => {
      if (hasTouch) await target.tap();
      else await target.click();
    };

    await press(field);
    const calendar = page.locator('.ui-date-picker__popover[role="dialog"]:visible');
    const body = calendar.locator('.ui-date-picker__body');
    const height = () => body.evaluate((node) => (node as HTMLElement).offsetHeight);
    await expect(calendar.getByRole('button', { pressed: true })).toBeFocused();
    return { field, submitted, press, calendar, body, height, calendarHeight: await height() };
  }

  test(`${adapter.name}: browse years and months in one calendar, then commit the clicked day`, async ({
    page,
    hasTouch,
    browserName,
  }) => {
    // WebKit needs the motion preference set before navigation.
    const reducedMotion = browserName === 'webkit' ? 'no-preference' : 'reduce';
    await page.emulateMedia({ reducedMotion });
    const { field, submitted, press, calendar, body, height, calendarHeight } = await openCalendar(
      page,
      hasTouch,
    );
    const year = calendar.getByRole('button', { name: 'Year', exact: true });
    if (browserName !== 'webkit') await page.emulateMedia({ reducedMotion: 'no-preference' });
    await calendar.evaluate((panel) => {
      panel.addEventListener('neoverse-motion-start', (event) => {
        if (event.target !== panel) return;
        panel.setAttribute(
          'data-test-calendar-motion',
          panel.getAttribute('data-calendar-part') ?? 'days',
        );
      });
    });

    await year.press('Enter');
    const years = calendar.getByRole('region', { name: 'Year', exact: true });
    const currentYear = years.getByRole('button', { name: '2026', exact: true });
    const oldestYear = years.getByRole('button', { name: '1970', exact: true });
    const newestYear = String(await page.evaluate(() => new Date().getFullYear() + 1));
    await expect(currentYear).toBeFocused();
    const yearGap = () =>
      body.evaluate((node) => {
        const header = node
          .closest('.ui-date-picker__popover')
          ?.querySelector('.ui-date-picker__header');
        return node.getBoundingClientRect().top - (header?.getBoundingClientRect().bottom ?? 0);
      });
    await expect.poll(yearGap).toBeGreaterThanOrEqual(10);
    await expect(years.getByRole('button').first()).toHaveText('1970');
    await expect(years.getByRole('button').last()).toHaveText(newestYear);
    await expect(calendar).toHaveAttribute('data-test-calendar-motion', 'year');
    await expect.poll(height).toBeLessThan(calendarHeight - 8);
    await currentYear.press('Home');
    await expect(oldestYear).toBeFocused();
    await oldestYear.press('Enter');
    await expect(years).toBeHidden();
    const months = calendar.getByRole('region', { name: 'Month', exact: true });
    await expect(months.getByRole('button', { name: 'November', exact: true })).toBeFocused();
    await expect(calendar).toHaveAttribute('data-test-calendar-motion', 'month');
    await expect(page.getByRole('dialog')).toHaveCount(1);
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await expect(calendar.getByRole('columnheader')).toHaveCount(0);
    await press(months.getByRole('button', { name: 'January', exact: true }));
    await expect(calendar.getByRole('button', { name: /January 15, 1970/ })).toBeFocused();
    await expect(calendar).toHaveAttribute('data-test-calendar-motion', 'days');
    await expect.poll(height).toBe(calendarHeight);
    await expect(
      calendar.getByRole('button', { name: 'Previous month', exact: true }),
    ).toBeDisabled();
    await expect(calendar.getByRole('button', { name: /December 31, 1969/ })).toBeDisabled();
    await expect(calendar.getByRole('button', { name: /^(Hour|Minute|Apply)$/ })).toHaveCount(0);
    await expect(submitted).toHaveValue('2026-11-15');
    await press(calendar.getByRole('button', { name: /January 16, 1970/ }));
    await expect(calendar).toBeHidden();
    await expect(submitted).toHaveValue('1970-01-16');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await field.press('ArrowDown');
    await expect(calendar.getByRole('button', { name: /January 16, 1970/ })).toBeFocused();
  });

  test(`${adapter.name}: Escape cancels month browsing before a reduced-motion keyboard commit`, async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const { field, submitted, press, calendar, body, height, calendarHeight } = await openCalendar(
      page,
      hasTouch,
    );
    await press(calendar.getByRole('button', { name: 'Month', exact: true }));
    await expect(calendar.getByRole('button', { name: 'November', exact: true })).toBeFocused();
    expect(await height()).toBeLessThan(calendarHeight);
    const animations = await body.evaluate(
      (node) => node.getAnimations().length + (node.firstElementChild?.getAnimations().length ?? 0),
    );
    expect(animations).toBe(0);
    await page.keyboard.press('Escape');
    await expect(calendar).toBeHidden();
    await expect(submitted).toHaveValue('2026-11-15');
    await field.press('ArrowDown');
    await expect(calendar.getByRole('button', { name: /November 15, 2026/ })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(calendar.getByRole('button', { name: /November 16, 2026/ })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(calendar).toBeHidden();
    await expect(field).toBeFocused();
    await expect(submitted).toHaveValue('2026-11-16');
  });
}
