import { test as base, expect, type Locator, type Page } from '@playwright/test';

/**
 * Interaction specs must not act while the fixture is still growing.
 *
 * The Design Lab mounts its specimen backdrops after `domcontentloaded`; their
 * heights grow by hundreds of pixels as fonts and inset material measurements
 * land. Firefox's scroll anchoring then adjusts the click that Playwright has
 * already aimed at a control, dispatching it to a neighbouring row. Wait for
 * the document height to stay unchanged across ten animation frames (capped so
 * a slow external font cannot stall the test) before measuring or clicking.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    const navigate = page.goto.bind(page);
    page.goto = async (url, options) => {
      const response = await navigate(url, { ...options, waitUntil: 'domcontentloaded' });
      await page.evaluate(async () => {
        const deadline = performance.now() + 1_500;
        let previousHeight = -1;
        let stableFrames = 0;
        while (performance.now() < deadline) {
          const { promise, resolve } = Promise.withResolvers<void>();
          requestAnimationFrame(() => resolve());
          await promise;
          const height = document.documentElement.scrollHeight;
          stableFrames = height === previousHeight ? stableFrames + 1 : 0;
          previousHeight = height;
          if (stableFrames >= 10) return;
        }
      });
      return response;
    };
    await use(page);
  },
});

export { expect };

type PointerPosition = { x: number; y: number };

type PointerDrag = {
  start: (position: PointerPosition) => Promise<void>;
  move: (position: PointerPosition, steps?: number) => Promise<void>;
  end: (cancel?: boolean) => Promise<void>;
};

/** Drive trusted touch input on the mobile Chromium project and mouse input elsewhere. */
export async function withPointerDrag(
  page: Page,
  hasTouch: boolean,
  run: (drag: PointerDrag) => Promise<void>,
): Promise<void> {
  const touch = hasTouch ? await page.context().newCDPSession(page) : undefined;
  let held = false;
  const end = async (cancel = false) => {
    if (!held) return;
    held = false;
    if (touch) {
      await touch.send('Input.dispatchTouchEvent', {
        type: cancel ? 'touchCancel' : 'touchEnd',
        touchPoints: [],
      });
    } else {
      await page.mouse.up();
    }
  };
  try {
    await run({
      start: async (position) => {
        if (touch) {
          await touch.send('Input.dispatchTouchEvent', {
            type: 'touchStart',
            touchPoints: [position],
          });
        } else {
          await page.mouse.move(position.x, position.y);
          await page.mouse.down();
        }
        held = true;
      },
      move: async (position, steps = 1) => {
        if (touch) {
          await touch.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [position],
          });
        } else {
          await page.mouse.move(position.x, position.y, { steps });
        }
      },
      end,
    });
  } finally {
    await end(true);
    await touch?.detach();
  }
}

export const themes = ['light', 'dark'] as const;
export type Theme = (typeof themes)[number];

/**
 * The two adapters share one contract, so most modules run the same scenario
 * against both fixtures. The Vue fixture is the Design Lab frame; React mounts
 * the same contract fixtures on its own route.
 */
export type Adapter = {
  name: 'Vue' | 'React';
  url: (theme: Theme, hash?: string) => string;
};

export const adapters: readonly Adapter[] = [
  {
    name: 'Vue',
    url: (theme, hash = 'forms') => `/frame?theme=${theme}&lang=en&contract-fixtures=1#${hash}`,
  },
  {
    name: 'React',
    url: (theme) => `/react-fixture?theme=${theme}&lang=en&contract-fixtures=1`,
  },
];

/** Removes the native popover API so the runtime takes its fallback path. */
export async function disablePopoverApi(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'showPopover');
    Reflect.deleteProperty(HTMLElement.prototype, 'hidePopover');
  });
}

/** Verifies that Tab advances from the trigger even while a native modal is fading out. */
export async function expectTabAfterModalEscape(
  trigger: Locator,
  modal: Locator,
  motionElement: Locator,
  key: 'Tab' | 'Shift+Tab',
): Promise<void> {
  await trigger.evaluate((element, backward) => {
    const destination = document.createElement('input');
    destination.setAttribute('aria-label', 'Tab destination');
    destination.dataset.contractTabDestination = '';
    element.insertAdjacentElement(backward ? 'beforebegin' : 'afterend', destination);
  }, key === 'Shift+Tab');
  await modal.evaluate((element) =>
    element.style.setProperty('--neoverse-motion-exit-duration', '2s'),
  );
  const page = trigger.page();
  await trigger.press('Enter');
  await expect(motionElement).toHaveCSS('opacity', '1');
  await page.keyboard.press('Escape');
  await expect(modal).toHaveAttribute('inert', '');
  await page.keyboard.press(key);
  await expect(page.locator('[data-contract-tab-destination]')).toBeFocused();
  await expect(modal).toBeHidden();
}

/** Reads the submitted entries of a form as a plain record. */
export async function formValues(form: Locator): Promise<Record<string, string>> {
  return form.evaluate((element) =>
    Object.fromEntries(
      Array.from(new FormData(element as HTMLFormElement).entries(), ([name, value]) => [
        name,
        String(value),
      ]),
    ),
  );
}

export async function describedTexts(control: Locator): Promise<Array<string | null>> {
  return control.evaluate((element) =>
    (element.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent?.trim() ?? null),
  );
}

/** Find the filter disclosure button in a SearchBox fixture. */
export function searchFilterButton(form: Locator) {
  return form.locator('[data-contract-searchbox-controls] button[aria-controls]');
}

/** Choose a filter option through its keyboard-opened listbox. */
export async function chooseSearchFilter(
  form: Locator,
  filter: 'team' | 'status',
  optionIndex: number,
) {
  const trigger = form.locator(`[data-contract-searchbox-filter="${filter}"]`);
  await trigger.press('ArrowDown');
  const listbox = await controlledPanel(trigger);
  await listbox.getByRole('option').nth(optionIndex).click();
}

/** Verify the visible SearchBox result IDs in their display order. */
export function expectSearchResults(form: Locator, ids: string[]) {
  return expect
    .poll(() =>
      form
        .locator('[data-contract-searchbox-result]')
        .evaluateAll((items) =>
          items.map((item) => item.getAttribute('data-contract-searchbox-result')),
        ),
    )
    .toEqual(ids);
}

/** Replay only a key the browser driver did not deliver, never a failed submission. */
export async function pressObservedEnter(control: Locator): Promise<void> {
  const page = control.page();
  await page.bringToFront();
  const probe = await control.evaluateHandle((element) => {
    const controller = new AbortController();
    const state = { controller, destination: null as 'control' | 'elsewhere' | null };
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Enter' && event.isTrusted) {
          state.destination = event.target === element ? 'control' : 'elsewhere';
        }
      },
      { capture: true, signal: controller.signal },
    );
    return state;
  });
  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await control.focus();
      await expect(control).toBeFocused();
      await page.keyboard.press('Enter', { delay: 80 });
      const destination = await probe.evaluate((state) => state.destination);
      if (destination === 'control') return;
      if (destination === 'elsewhere') throw new Error('Enter reached a different control');
    }
    throw new Error('The browser driver did not deliver a trusted Enter keydown');
  } finally {
    await probe.evaluate(({ controller }) => controller.abort());
    await probe.dispose();
  }
}

/** Read the actual transition endpoints rather than a runner-dependent frame. */
export async function sampleSearchFilterMotion(
  page: Page,
  panelId: string,
  trigger: () => Promise<void>,
) {
  const capture = await page.evaluateHandle((id) => {
    const observer = new AbortController();
    const panel = document.getElementById(id);
    if (panel === null) throw new Error('The SearchBox filter panel is missing');
    const result = new Promise<{
      panel: Element;
      transitions: CSSTransition[];
      times: (CSSNumberish | null)[];
    } | null>((resolve) => {
      const captureTransitions = () => {
        const transitions = panel
          .getAnimations()
          .filter(
            (animation): animation is CSSTransition =>
              animation instanceof CSSTransition &&
              ['opacity', 'translate', 'scale'].includes(animation.transitionProperty),
          );
        if (transitions.length !== 3) return;
        const times = transitions.map((transition) => transition.currentTime);
        for (const transition of transitions) transition.pause();
        observer.abort();
        resolve({ panel, transitions, times });
      };
      // Inspect the committed overlay state before paint, with transitionrun as a fallback.
      const changes = new MutationObserver(captureTransitions);
      changes.observe(panel, { attributes: true });
      panel.addEventListener('transitionrun', captureTransitions, { signal: observer.signal });
      const timer = window.setTimeout(() => {
        observer.abort();
        resolve(null);
      }, 8_000);
      observer.signal.addEventListener(
        'abort',
        () => {
          window.clearTimeout(timer);
          changes.disconnect();
        },
        { once: true },
      );
    });
    return { observer, result };
  }, panelId);
  try {
    await trigger();
    return await capture.evaluate(async ({ result }) => {
      const state = await result;
      if (state === null) throw new Error('The SearchBox filter motion did not start');
      const { panel, transitions, times } = state;
      await Promise.all(transitions.map((transition) => transition.ready));
      const boundsAt = (progress: number) => {
        for (const transition of transitions) {
          // Keep opacity paused so exit cleanup cannot remove the measured box.
          if (transition.transitionProperty === 'opacity') continue;
          transition.currentTime = Number(transition.effect?.getTiming().duration) * progress;
        }
        const { x, y, width, height } = panel.getBoundingClientRect();
        return { x, y, width, height };
      };
      const from = boundsAt(0);
      const to = boundsAt(1);
      for (const [index, transition] of transitions.entries()) {
        transition.currentTime = times[index] ?? null;
        transition.play();
      }
      return { from, to };
    });
  } finally {
    await capture.evaluate(({ observer }) => observer.abort());
    await capture.dispose();
  }
}

/** Asserts that an overlay panel is open, whichever dismissal path owns it. */
export async function expectPanelOpen(panel: Locator): Promise<void> {
  await expect(panel).toBeVisible();
  await expect(panel).not.toHaveAttribute('hidden', '');
}

/** A panel must leave the layout and its trigger must report the collapsed state. */
export async function expectPanelClosed(panel: Locator, trigger: Locator): Promise<void> {
  await expect(panel).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
}

/** Resolve a trigger's controlled panel by id, wherever the overlay is portaled. */
export async function controlledPanel(trigger: Locator): Promise<Locator> {
  const id = await trigger.getAttribute('aria-controls');
  if (id === null) throw new Error('The trigger has no controlled panel');
  return trigger.page().locator(`[id=${JSON.stringify(id)}]`);
}

/** Render CSS colors to RGBA bytes so equivalent srgb/oklab values compare equal. */
export function colorPixels(page: Page, colors: string[]): Promise<number[][]> {
  return page.evaluate((values: string[]) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('A 2D canvas is required for color comparison');
    return values.map((color) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    });
  }, colors);
}

export async function openContextMenuAtZone(page: Page, offset = { x: 24, y: 16 }) {
  const zone = page.locator('[data-context-menu-zone]');
  await zone.scrollIntoViewIfNeeded();
  const box = await zone.boundingBox();
  if (box === null) throw new Error('The context menu zone must be laid out');
  await page.mouse.click(box.x + offset.x, box.y + offset.y, { button: 'right' });
  const panel = page.locator('.ui-context-menu');
  await expect(panel).toBeVisible();
  return panel;
}

/** The document must never scroll sideways at a supported viewport. */
export async function expectNoPageOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, 'the page must not scroll horizontally').toBeLessThanOrEqual(1);
}
