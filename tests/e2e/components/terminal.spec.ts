import { expect, test } from '@playwright/test';
import { controlledPanel } from '../../support/e2e';
import {
  expectScrolledCaret,
  fillCaretAtRest,
  measureCaret,
  pauseCaretFlights,
  sampleCaretFlight,
} from '../../support/motion';

test.describe('terminal', () => {
  test('terminal actions fit inside a narrow Glass header', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/react-fixture?theme=light&lang=en&material=glass&contract-fixtures=1');
    const header = page.locator(
      '[data-react-adapter="UiTerminalSurface"] .ui-terminal-surface__header',
    );
    await expect(header).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const bounds = await header.evaluate((element) => {
      const frame = element.getBoundingClientRect();
      return [...element.querySelectorAll('.ui-terminal-surface__actions button')].map((button) => {
        const rect = button.getBoundingClientRect();
        return rect.left >= frame.left && rect.right <= frame.right;
      });
    });
    expect(bounds).toContain(true);
    expect(bounds).not.toContain(false);
  });

  test('Vue: commands append to the transcript and keep the tail in view', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#terminal', { waitUntil: 'domcontentloaded' });
    const terminal = page.locator('.ui-terminal-surface');
    const transcript = terminal.locator('.ui-terminal-transcript');
    const input = terminal.locator('.ui-terminal-prompt__editor');

    await expect(terminal).toHaveCSS('backdrop-filter', /blur\(18px\)/);
    await terminal.evaluate((element) => element.setAttribute('data-neoverse-material', 'solid'));
    await expect(terminal).toHaveCSS('backdrop-filter', 'none');
    await expect(transcript).toHaveAttribute('aria-label', 'Terminal history');
    await expect(transcript.locator('[role="log"]')).toHaveAttribute('aria-live', 'polite');
    await expect(terminal.locator('.ui-input')).toHaveCount(0);

    const recorded = transcript.locator('.ui-terminal-echo').first();
    await expect(recorded.locator('.ui-terminal-echo__text')).toHaveText('echo hello');
    await expect(recorded.locator('input, textarea, [contenteditable="true"]')).toHaveCount(0);

    for (let index = 0; index < 20; index += 1) {
      await input.fill(`echo ${index}`);
      await input.press('Enter');
    }
    await expect(transcript.locator('.ui-terminal-echo')).toHaveCount(21);
    await expect(transcript.locator('.ui-terminal-echo__text').last()).toHaveText('echo 19');
    await expect(input).toHaveValue('');
    await expect
      .poll(() =>
        transcript.evaluate(
          (element) => element.scrollHeight - element.clientHeight - element.scrollTop,
        ),
      )
      .toBeLessThan(4);
  });

  test('Vue: accepting a suggestion edits only a collapsed caret at the end', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#terminal', { waitUntil: 'domcontentloaded' });
    const input = page.locator('.ui-terminal-prompt__editor');
    const suffix = page.locator('.ui-terminal-prompt__ghost-suffix');
    await input.fill('ec');
    await expect(suffix).toHaveText('ho hello');
    await input.press('Shift+ArrowLeft');
    await expect(suffix).toHaveCount(0);
    await input.press('ArrowRight');
    await expect(input).toHaveValue('ec');
    await expect(suffix).toHaveText('ho hello');
    await input.press('ArrowRight');
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('echo hello');
    await expect(suffix).toHaveCount(0);
    await page.keyboard.type('!');
    await input.press('Enter');
    await expect(page.locator('.ui-terminal-echo__text').last()).toHaveText('echo hello!');
  });

  test('Vue: composition does not submit a half-finished command', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#terminal', { waitUntil: 'domcontentloaded' });
    const terminal = page.locator('.ui-terminal-surface');
    const transcript = terminal.locator('.ui-terminal-transcript');
    const input = terminal.locator('.ui-terminal-prompt__editor');
    const commands = transcript.locator('.ui-terminal-echo');
    await expect(commands).toHaveCount(1);

    await input.fill('中文输入');
    await input.evaluate((element) => {
      element.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }),
      );
    });
    await expect(commands).toHaveCount(1);
    await expect(input).toHaveValue('中文输入');
  });

  test('Vue: a reader position survives appended output', async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#terminal', { waitUntil: 'domcontentloaded' });
    const terminal = page.locator('.ui-terminal-surface');
    const transcript = terminal.locator('.ui-terminal-transcript');
    const input = terminal.locator('.ui-terminal-prompt__editor');

    for (let index = 0; index < 12; index += 1) {
      await input.fill(`echo ${index}`);
      await input.press('Enter');
    }
    await transcript.evaluate((element) => {
      element.scrollTop = 0;
      element.dispatchEvent(new Event('scroll'));
    });
    await input.blur();
    const readerScroll = await transcript.evaluate((element) => element.scrollTop);

    await input.fill('echo preserve-scroll');
    await input.press('Enter');
    await expect.poll(() => transcript.evaluate((element) => element.scrollTop)).toBe(readerScroll);
    await expect(transcript.locator('.ui-terminal-echo__text').last()).toHaveText(
      'echo preserve-scroll',
    );
  });

  for (const adapter of ['Vue', 'React']) {
    test(`${adapter}: a running command keeps focus and shows progress at the start of the editor`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(
        adapter === 'Vue'
          ? '/frame?theme=light&lang=en#terminal'
          : '/react-fixture?theme=light&lang=en&contract-fixtures=1',
      );
      const prompt = page.locator('.ui-terminal-prompt');
      const input = prompt.locator('input');
      const toggle = page.locator('[data-terminal-busy]');
      const ghost = prompt.locator('.ui-terminal-prompt__ghost');
      const caret = prompt.locator('.ui-terminal-prompt__caret');
      const spinner = prompt.locator('.ui-terminal-prompt__busy svg');
      const arc = spinner.locator('.ui-spinner__arc');
      const command = adapter === 'Vue' ? 'ec' : 'he';
      await input.fill(command);
      await expect(ghost).toBeVisible();
      const label = await input.getAttribute('aria-label');
      // Change command state without moving keyboard focus to the fixture button.
      await toggle.dispatchEvent('click');
      await expect(input).toBeFocused();
      await expect(input).toHaveJSProperty('readOnly', true);
      await expect(input).toHaveAttribute('aria-busy', 'true');
      await expect(input).not.toHaveAttribute('aria-label', label ?? '');
      await expect(input).toHaveCSS('caret-color', 'rgba(0, 0, 0, 0)');
      await expect(ghost).toHaveCount(0);
      await expect(caret).toHaveCount(0);
      await page.keyboard.type('x');
      await expect(input).toHaveValue(command);
      await expect(spinner).toBeVisible();
      await expect(arc).toHaveCSS('animation-name', 'none');
      for (const size of [14, 21]) {
        await page.addStyleTag({
          content: `.ui-terminal-prompt { --neoverse-typography-body-sm-size: ${size}px; font-size: ${size}px; }`,
        });
        const editor = await input.boundingBox();
        const glyph = await spinner.boundingBox();
        if (!editor || !glyph) throw new Error('Missing command editor or progress indicator');
        expect(Math.abs(glyph.x - editor.x)).toBeLessThan(1);
        expect(Math.abs(glyph.y + glyph.height / 2 - editor.y - editor.height / 2)).toBeLessThan(1);
      }
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await expect(arc).toHaveCSS('animation-iteration-count', 'infinite');
      await toggle.dispatchEvent('click');
      await expect(spinner).toHaveCount(0);
      await expect(input).toBeFocused();
      await expect(input).toBeEditable();
      await expect(caret).toBeVisible();
      await expect(ghost).toBeVisible();
      await page.keyboard.type('x');
      await expect(input).toHaveValue(`${command}x`);
    });
  }

  test('React: prompt suggestions follow focus, caret and input state', async ({ page }) => {
    await page.goto('/react-fixture?theme=light&lang=en&contract-fixtures=1', {
      waitUntil: 'domcontentloaded',
    });
    const input = page.locator('[data-react-adapter="UiTerminalPrompt"]');
    const ghost = page.locator('.ui-terminal-prompt__ghost-suffix');

    await input.fill('he');
    await expect(ghost).toHaveText('lp --all');
    await input.press('ArrowLeft');
    await expect(ghost).toHaveCount(0);
    await input.press('End');
    await expect(ghost).toHaveText('lp --all');

    await input.dispatchEvent('compositionstart', { data: '' });
    await expect(ghost).toHaveCount(0);
    await input.dispatchEvent('compositionend', { data: '' });
    await expect(ghost).toHaveText('lp --all');

    await input.press('Tab');
    await expect(input).toHaveValue('he');
    await expect(ghost).toHaveCount(0);

    await page.locator('[data-parity-loading]').click();
    await input.focus();
    await expect(input).toHaveAttribute('readonly', '');
    await expect(ghost).toHaveCount(0);
    await page.locator('[data-parity-loading]').click();

    await page.locator('[data-parity-password]').click();
    await input.focus();
    await expect(input).toHaveAttribute('type', 'password');
    await expect(ghost).toHaveCount(0);
    await input.press('End');
    const mask = page.locator('.ui-terminal-prompt__caret');
    await expect(mask).toHaveText(/^[\u2022\u25cf]{2}$/);
    await expect(mask.locator('.ui-terminal-prompt__caret-glyph')).toHaveCSS(
      'animation-name',
      'ui-caret-breathe',
    );
    await input.press('ArrowLeft');
    await expect(mask).toHaveText(/^[\u2022\u25cf]$/);
    await expectScrolledCaret(input);
    await expect(mask).toHaveText(/^[\u2022\u25cf]+$/);
    await expect(ghost).toHaveCount(0);

    await page.locator('[data-parity-disabled]').click();
    await expect(input).toBeDisabled();
    await page.locator('[data-parity-mount]').click();
    await expect(input).toHaveCount(0);
    await page.locator('[data-parity-mount]').click();
    await expect(input).toHaveCount(1);
  });

  test('React: the transcript keeps the tail while output is appended', async ({ page }) => {
    await page.goto('/react-fixture?theme=light&lang=en&contract-fixtures=1', {
      waitUntil: 'domcontentloaded',
    });
    const input = page.locator('[data-react-adapter="UiTerminalPrompt"]');
    const transcript = page.locator('[data-react-adapter="UiTerminalTranscript"]');
    const bottom = () =>
      transcript.evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop);

    for (let index = 0; index < 12; index += 1) {
      await input.fill(`${index}: ${'long output wraps in the terminal '.repeat(4)}`);
      await input.press('Enter');
    }
    await expect.poll(bottom).toBeLessThanOrEqual(3);
    await page.setViewportSize({ width: 480, height: 900 });
    await expect.poll(bottom).toBeLessThanOrEqual(3);
  });

  for (const adapter of ['React', 'Vue'] as const) {
    test(`${adapter}: long rows scroll independently of the transcript`, async ({ page }) => {
      await page.goto(
        adapter === 'React'
          ? '/react-fixture?theme=light&lang=en&contract-fixtures=1'
          : '/frame?theme=light&lang=en#terminal',
      );
      const terminal = page.locator('.ui-terminal-surface').first();
      const transcript = terminal.locator('.ui-terminal-transcript');
      for (const selector of [
        '.ui-terminal-line__content',
        '.ui-terminal-echo .ui-terminal-prompt__context',
        '.ui-terminal-prompt .ui-terminal-prompt__context',
      ]) {
        const viewport = terminal.locator(selector).first();
        const row = viewport.locator('..');
        const rail = row.locator('[data-orientation="horizontal"]');
        await expect(viewport).toHaveCSS('scrollbar-width', 'none');
        // Finish scrolling the fixture before narrowing the row starts the auto-hide timer.
        await viewport.scrollIntoViewIfNeeded();
        const before = await transcript.evaluate((element) => element.scrollTop);
        await row.evaluate((element) => {
          element.style.maxWidth = '10rem';
        });
        await expect(rail).toHaveAttribute('data-visible', 'true');
        const box = await rail.boundingBox();
        if (!box) throw new Error('Missing horizontal terminal rail');
        await page.mouse.click(box.x + box.width - 2, box.y + box.height / 2);
        await expect
          .poll(() => viewport.evaluate((element) => element.scrollLeft))
          .toBeGreaterThan(0);
        expect(await transcript.evaluate((element) => element.scrollTop)).toBe(before);
      }
    });

    test(`${adapter}: reader intent wins over a same-frame column resize`, async ({ page }) => {
      await page.goto(
        adapter === 'React'
          ? '/react-fixture?theme=light&contract-fixtures=1'
          : '/frame?theme=light&lang=en#terminal',
        { waitUntil: 'domcontentloaded' },
      );
      const terminal = page.locator(
        adapter === 'React' ? '[data-react-adapter="UiTerminalSurface"]' : '.ui-terminal-surface',
      );
      const input = terminal.locator('input').first();
      const transcript = terminal.locator('.ui-terminal-transcript');
      const rails = transcript.locator('..').locator(':scope > .ui-scrollbar-origin .ui-scrollbar');
      await expect(rails).toHaveCount(2);
      await expect(transcript).toHaveCSS('scrollbar-width', 'none');

      for (let index = 0; index < 12; index += 1) {
        await input.fill(`${index}: ${'output wraps when the column resizes '.repeat(4)}`);
        await input.press('Enter');
      }
      await expect
        .poll(() =>
          transcript.evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop),
        )
        .toBeLessThanOrEqual(3);

      await input.blur();
      await transcript.evaluate((node) => {
        node.style.width = `${Math.max(240, node.clientWidth - 20)}px`;
        node.dispatchEvent(new WheelEvent('wheel', { deltaY: -1000, bubbles: true }));
        node.scrollTop = 0;
        node.dispatchEvent(new Event('scroll'));
      });
      await expect.poll(() => transcript.evaluate((node) => node.scrollTop)).toBe(0);
    });
  }

  test('terminal size motion avoids per-frame ResizeObserver deliveries', async ({ page }) => {
    await page.addInitScript(() => {
      const metrics = { bodyDeliveries: 0 };
      Object.defineProperty(window, '__terminalMotionMetrics', { value: metrics });
      const Native = window.ResizeObserver;
      window.ResizeObserver = class extends Native {
        constructor(callback: ResizeObserverCallback) {
          super((entries, observer) => {
            metrics.bodyDeliveries += entries.filter(({ target }) =>
              target.matches('.ui-terminal-surface__body'),
            ).length;
            callback(entries, observer);
          });
        }
      };
    });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/frame?theme=light&lang=en#terminal', { waitUntil: 'domcontentloaded' });
    const body = page.locator('.ui-terminal-surface__body');
    const expand = page.locator('.ui-terminal-surface [data-window-action="maximize"]');
    await expect(expand).toBeVisible();
    const { duration, deliveries } = await body.evaluate(async (element) => {
      const button = element
        .closest('.ui-terminal-surface')
        ?.querySelector<HTMLButtonElement>('[data-window-action="maximize"]');
      if (!button) throw new Error('Missing maximize button');
      const metrics = Reflect.get(window, '__terminalMotionMetrics') as { bodyDeliveries: number };
      const drainLayout = () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });

      // Count resize notifications from the expansion, not first-paint font
      // reflow or pointer and scrolling work before the action.
      await document.fonts.ready;
      await drainLayout();
      const before = metrics.bodyDeliveries;
      button.click();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      const animation = element.getAnimations()[0];
      if (!animation?.effect) throw new Error('Missing size motion');
      const duration = Number(animation.effect.getTiming().duration);
      await animation.finished;
      await drainLayout();
      return { duration, deliveries: metrics.bodyDeliveries - before };
    });
    console.log('terminal size motion: duration', duration, 'ms; observer deliveries', deliveries);
    expect(duration).toBeGreaterThan(0);
    expect(deliveries).toBeLessThanOrEqual(2);
  });

  for (const adapter of ['Vue', 'React'] as const) {
    test(`${adapter}: terminal expansion uses interruptible spatial size motion`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(
        adapter === 'Vue'
          ? '/frame?theme=light&lang=en#terminal'
          : '/react-fixture?theme=light&contract-fixtures=1',
        { waitUntil: 'domcontentloaded' },
      );
      const terminal = page.locator('.ui-terminal-surface');
      const body = terminal.locator('.ui-terminal-surface__body');
      const expand = terminal.locator('[data-window-action="maximize"]');
      const input = terminal.locator('.ui-terminal-prompt__editor');
      await input.fill('preserved draft');
      // Allow the initial ResizeObserver geometry to be cached before changing state.
      await body.evaluate(
        () =>
          new Promise<void>((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
          }),
      );
      const initialHeight = await body.evaluate((element) => (element as HTMLElement).offsetHeight);
      // Capture at creation: a loaded runner can finish either effect between Playwright calls.
      const sizeMotion = await body.evaluateHandle((element) => {
        const sample: { interrupted: number | null; reverseFrom: number | null } = {
          interrupted: null,
          reverseFrom: null,
        };
        const animate = element.animate.bind(element);
        element.animate = (...args) => {
          const animation = animate(...args);
          const effect = animation.effect;
          if (!(effect instanceof KeyframeEffect)) return animation;
          const [from, to] = effect.getKeyframes();
          if (typeof from?.height !== 'string' || typeof to?.height !== 'string') return animation;
          if (from.height === to.height) return animation;
          if (sample.interrupted === null) {
            animation.pause();
            animation.currentTime = Number(effect.getTiming().duration) * 0.25;
            sample.interrupted = (element as HTMLElement).offsetHeight;
          } else {
            sample.reverseFrom ??= Number.parseFloat(from.height);
          }
          return animation;
        };
        return sample;
      });
      await expand.click();
      await expect(terminal).toHaveAttribute('data-maximized', 'true');
      const readSizeMotion = () => sizeMotion.evaluate((sample) => ({ ...sample }));
      await expect.poll(async () => (await readSizeMotion()).interrupted).not.toBeNull();
      const { interrupted } = await readSizeMotion();
      if (interrupted === null) throw new Error('Missing size animation');
      expect(interrupted).toBeGreaterThan(initialHeight);
      await expand.click();
      await expect(expand).toHaveAttribute('aria-expanded', 'false');
      // The reverse run must start at the interrupted geometry, not at the fully expanded endpoint.
      await expect
        .poll(async () => (await readSizeMotion()).reverseFrom)
        .toBeCloseTo(interrupted, 0);
      await expect.poll(() => body.evaluate((element) => element.getAnimations().length)).toBe(0);
      await expect
        .poll(() => body.evaluate((element) => (element as HTMLElement).offsetHeight))
        .toBe(initialHeight);
      await expect(input).toHaveValue('preserved draft');

      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expand.click();
      await expect(expand).toHaveAttribute('aria-expanded', 'true');
      expect(await body.evaluate((element) => element.getAnimations().length)).toBe(0);
      expect(
        await body.evaluate((element) => (element as HTMLElement).offsetHeight),
      ).toBeGreaterThan(initialHeight);
    });
  }

  test('Vue terminal switches macOS, Windows, Linux and auto titlebar styles with decorative lights and expand/restore', async ({
    page,
  }) => {
    await page.goto('/frame?theme=light&lang=en#terminal', { waitUntil: 'domcontentloaded' });
    const terminal = page.locator('.ui-terminal-surface');
    const titlebarTrigger = page.getByRole('combobox', { name: 'Titlebar style' });
    const selectTitlebar = async (label: string) => {
      await titlebarTrigger.click();
      const panel = await controlledPanel(titlebarTrigger);
      await panel.getByRole('option', { name: label, exact: true }).click();
    };

    const initialTitlebar = await terminal.getAttribute('data-titlebar');
    expect(['default', 'macos', 'windows', 'linux']).toContain(initialTitlebar);

    await selectTitlebar('macOS');
    await expect(terminal).toHaveAttribute('data-titlebar', 'macos');
    await expect(terminal.locator('.ui-terminal-surface__window-light')).toHaveCount(3);
    await expect(terminal.locator('.ui-terminal-surface__window-controls button')).toHaveCount(0);
    await expect(terminal.locator('.ui-terminal-surface__window-controls')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    const maximizeButton = terminal.locator('[data-window-action="maximize"]');
    await maximizeButton.click();
    await expect(terminal).toHaveAttribute('data-maximized', 'true');
    await expect(maximizeButton).toHaveAttribute('aria-expanded', 'true');
    await expect(terminal.locator('.ui-terminal-transcript')).toBeVisible();
    await maximizeButton.click();
    await expect(maximizeButton).toHaveAttribute('aria-expanded', 'false');

    await selectTitlebar('Windows');
    await expect(terminal).toHaveAttribute('data-titlebar', 'windows');
    await expect(terminal.locator('.ui-terminal-surface__app-icon svg')).toBeVisible();
    await expect(terminal.locator('[data-window-action]')).toHaveCount(1);

    await selectTitlebar('Linux / GNOME');
    await expect(terminal).toHaveAttribute('data-titlebar', 'linux');
    await expect(terminal.locator('.ui-terminal-surface__app-icon')).toBeVisible();
    await expect(terminal.locator('[data-window-action]')).toHaveCount(1);

    const preset = page.getByRole('combobox', { name: 'Prompt preset' });
    for (const [label, value] of [
      ['Powerline', 'powerline'],
      ['Capsule', 'capsule'],
      ['Minimal', 'minimal'],
      ['Tokyo Night', 'tokyo-night'],
    ] as const) {
      await preset.click();
      const panel = await controlledPanel(preset);
      await panel.getByRole('option', { name: label, exact: true }).click();
      await expect(terminal.locator('.ui-terminal-prompt')).toHaveAttribute('data-preset', value);
      await expect(terminal.locator('.ui-terminal-echo').first()).toHaveAttribute(
        'data-preset',
        value,
      );
    }
  });

  test('Vue terminal commandline recognizes OS, shell, browser and runtime icons', {
    tag: '@desktop-baseline',
  }, async ({ page }) => {
    await page.goto('/frame?theme=light&lang=en#terminal', { waitUntil: 'domcontentloaded' });
    const terminal = page.locator('.ui-terminal-surface');
    const promptHostSegment = terminal.locator(
      '.ui-terminal-prompt .ui-terminal-prompt__segment[data-tone="host"]',
    );
    const runtimeSegment = terminal.locator(
      '.ui-terminal-prompt .ui-terminal-prompt__segment[data-tone="runtime"]',
    );

    const detectedIcon = await promptHostSegment.getAttribute('data-icon');
    expect(detectedIcon).toBeTruthy();
    expect(detectedIcon).not.toBe('auto');
    await expect(promptHostSegment.locator('svg')).toBeVisible();
    await expect(runtimeSegment).toHaveAttribute('data-icon', 'bun');
    await expect(runtimeSegment.locator('svg')).toBeVisible();

    for (const expectedIcon of [
      'powershell',
      'windows-terminal',
      'macos',
      'ubuntu',
      'vscode',
    ] as const) {
      await page.locator(`[data-terminal-icon-chip="${expectedIcon}"]`).click();
      await expect(promptHostSegment).toHaveAttribute('data-icon', expectedIcon);
      await expect(promptHostSegment.locator('.sr-only')).toHaveText(expectedIcon);
    }

    const input = terminal.locator('.ui-terminal-prompt__editor');
    await input.fill('pwsh --version');
    await input.press('Enter');
    const latestEchoHost = terminal
      .locator('.ui-terminal-transcript .ui-terminal-echo')
      .last()
      .locator('.ui-terminal-prompt__segment[data-tone="host"]');
    await expect(latestEchoHost).toHaveAttribute('data-icon', 'vscode');
  });

  test('React terminal renders titlebar presets, caption controls and commandline icon recognition', async ({
    page,
  }) => {
    await page.goto('/react-fixture?theme=light&contract-fixtures=1', {
      waitUntil: 'domcontentloaded',
    });
    const terminal = page.locator('[data-react-adapter="UiTerminalSurface"]');
    const promptHostSegment = terminal.locator(
      '.ui-terminal-prompt .ui-terminal-prompt__segment[data-tone="host"]',
    );
    const titlebarButton = page.locator('[data-react-titlebar-cycle]');
    const iconButton = page.locator('[data-react-icon-cycle]');

    await expect(promptHostSegment.locator('svg')).toBeVisible();

    await titlebarButton.click();
    await expect(terminal).toHaveAttribute('data-titlebar', 'macos');
    await terminal.locator('[data-window-action="maximize"]').click();
    await expect(terminal).toHaveAttribute('data-maximized', 'true');

    await titlebarButton.click();
    await expect(terminal).toHaveAttribute('data-titlebar', 'windows');
    await expect(terminal.locator('.ui-terminal-surface__app-icon svg')).toBeVisible();

    await iconButton.click();
    await expect(promptHostSegment).toHaveAttribute('data-icon', 'windows-terminal');
    await iconButton.click();
    await expect(promptHostSegment).toHaveAttribute('data-icon', 'powershell');
  });

  for (const adapter of ['Vue', 'React'] as const) {
    test(`${adapter}: prompt caret stretches and reverses across navigation and edits`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await pauseCaretFlights(page);
      await page.goto(
        adapter === 'Vue'
          ? '/frame?theme=light&lang=en#terminal'
          : '/react-fixture?theme=light&contract-fixtures=1',
        { waitUntil: 'domcontentloaded' },
      );
      const terminal = page.locator(
        adapter === 'Vue' ? '.ui-terminal-surface' : '[data-react-adapter="UiTerminalSurface"]',
      );
      const input = terminal.locator('.ui-terminal-prompt__editor');
      const prefix = terminal.locator('.ui-terminal-prompt__caret-prefix');
      await input.click();
      await expect(terminal.locator('.ui-terminal-prompt__caret-glyph')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const { glyph, resting } = await fillCaretAtRest(input, 'hello world');
      await expect(prefix).toHaveText('hello world');

      await input.press('Home');
      await expect(prefix).toHaveText('');
      const stretch = await sampleCaretFlight(glyph, 0.27);
      if (!stretch) throw new Error('Missing prompt caret movement');
      expect(stretch.width).toBeGreaterThan(resting.width + 10);
      expect(stretch.height).toBeCloseTo(resting.height, 0);
      await expect(glyph).toBeHidden();
      const trail = terminal.locator('.ui-caret-flight');
      await expect(trail).toBeVisible();
      await expect(trail).toHaveCSS(
        'background-color',
        await glyph.evaluate((node) => getComputedStyle(node).color),
      );

      await input.press('End');
      await expect(prefix).toHaveText('hello world');
      const reversal = await sampleCaretFlight(glyph, 0);
      if (!reversal) throw new Error('Missing prompt caret reversal');
      expect(reversal.left).toBeCloseTo(stretch.left, 0);
      expect(reversal.width).toBeCloseTo(stretch.width, 0);

      // A keystroke redirects the moving bar from the shape already on screen.
      await input.press('KeyX');
      await expect(prefix).toHaveText('hello worldx');
      const typing = await sampleCaretFlight(glyph, 0, true);
      if (!typing) throw new Error('Typing interrupted caret movement');
      expect(typing.left).toBeCloseTo(reversal.left, 0);
      expect(typing.width).toBeCloseTo(reversal.width, 0);
      await expect(glyph).toBeVisible();
      expect((await measureCaret(glyph)).x).toBeGreaterThan(resting.x);

      await input.press('Backspace');
      await expect(prefix).toHaveText('hello world');
      const backspace = await sampleCaretFlight(glyph, 0.27, true);
      if (!backspace) throw new Error('Missing backspace movement');
      expect(backspace.width).toBeGreaterThan(resting.width);
      await expect(glyph).toBeVisible();
      expect((await measureCaret(glyph)).x).toBeCloseTo(resting.x, 0);
      await input.press('Control+Backspace');
      await expect(prefix).toHaveText('hello ');
      const deleting = await sampleCaretFlight(glyph, 0.27);
      if (!deleting) throw new Error('Missing word deletion movement');
      const deleted = await measureCaret(glyph);
      await input.press('KeyX');
      await expect(prefix).toHaveText('hello x');
      const retyping = await sampleCaretFlight(glyph, 0, true);
      if (!retyping) throw new Error('Missing movement after word deletion');
      expect(retyping.left).toBeCloseTo(deleting.left, 0);
      expect(retyping.width).toBeCloseTo(deleting.width, 0);
      await expect(glyph).toBeVisible();
      const retyped = await measureCaret(glyph);
      expect(retyped.x).toBeGreaterThan(deleted.x);
      expect(retyped.x).toBeLessThan(resting.x);

      await input.press('ArrowLeft');
      await expect(prefix).toHaveText('hello ');
      const short = await sampleCaretFlight(glyph, 0.27, true);
      if (!short) throw new Error('Missing single-character movement');
      expect(short.duration).toBeLessThan(stretch.duration);
      await expect(glyph).toBeVisible();
      await expect(trail).toBeHidden();
      await expect(glyph).toHaveCSS('animation-name', 'ui-caret-breathe');

      await page.emulateMedia({ reducedMotion: 'reduce' });
      await input.press('Home');
      await expect(prefix).toHaveText('');
      expect(await sampleCaretFlight(glyph, 0)).toBeNull();
      await input.press('KeyA');
      await expect(prefix).toHaveText('a');
      expect(await sampleCaretFlight(glyph, 0)).toBeNull();
      await input.press('Backspace');
      await expect(prefix).toHaveText('');
      expect(await sampleCaretFlight(glyph, 0)).toBeNull();
      await expect(glyph).toBeVisible();
      await expectScrolledCaret(input);
    });
  }
});
