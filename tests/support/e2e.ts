import { test as base, expect, type Locator, type Page } from '@playwright/test';

/**
 * Wait for layout to settle before interacting. Fonts and specimen backdrops
 * can move a row under a pending click as Firefox adjusts scroll anchoring.
 * Cap the wait so a slow font cannot stall the test.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    const navigate = page.goto.bind(page);
    page.goto = async (url, options) => {
      // Fragment navigation can move focus back to the target at load, after
      // a deep-linked editor has already accepted its first keyboard event.
      const waitUntil = url.includes('#') ? 'load' : 'domcontentloaded';
      const response = await navigate(url, { waitUntil, ...options });
      // The React header alone can stay at viewport height for ten frames
      // while Suspense loads the actual interactive sections.
      if (new URL(page.url()).pathname === '/react-fixture') {
        await page.locator('[data-react-adapter]').first().waitFor({ state: 'attached' });
      }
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

/** Match the primary pointer capability used by hover styles. */
export function canHover(page: Page): Promise<boolean> {
  return page.evaluate(() => matchMedia('(hover: hover)').matches);
}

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

export async function disableWebGL(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind,
      ...arguments_
    ) {
      if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') return null;
      return Reflect.apply(getContext, this, [kind, ...arguments_]);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
}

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

/** Seek a control's real transition before a slow click can consume the whole glide. */
export async function sampleControlMotion(
  control: Locator,
  trigger: () => Promise<void>,
  property?: string,
  stops = [0, 0.25, 0.5, 0.75, 1],
) {
  const sample = await control.evaluateHandle(
    (element, { property, stops }) => {
      const listener = new AbortController();
      const paint = element.querySelector('.ui-dock__selection') ?? element;
      const measure = () => {
        const box = paint.getBoundingClientRect();
        const style = getComputedStyle(paint);
        return {
          width: box.width,
          height: box.height,
          x: box.left + box.width / 2,
          y: box.top + box.height / 2,
          visible:
            style.visibility === 'visible' && style.opacity === '1' && box.width * box.height > 0,
          // Layout width can legitimately change between different label lengths.
          distortion: Math.abs(
            box.width / Number.parseFloat(style.width) -
              box.height / Number.parseFloat(style.height),
          ),
        };
      };
      const frames: ReturnType<typeof measure>[] = [];
      const capture = async () => {
        // Hover can replace press color while WebKit pauses the geometry.
        // Leave that independent feedback running through the measurement.
        const animations = element
          .getAnimations({ subtree: paint !== element })
          .filter(
            (a) =>
              a.playState === 'running' &&
              (a.id === 'selection-glide' ||
                (a instanceof CSSTransition && !a.transitionProperty.endsWith('color'))),
          );
        if (
          !animations.some(
            (a) => a instanceof CSSTransition && (!property || a.transitionProperty === property),
          )
        )
          return;
        listener.abort();
        const times = animations.map((animation) => animation.currentTime);
        for (const animation of animations) animation.pause();
        await Promise.all(animations.map((animation) => animation.ready));
        for (const progress of stops) {
          for (const animation of animations) {
            animation.currentTime = Number(animation.effect?.getTiming().duration) * progress;
          }
          frames.push(measure());
        }
        animations.forEach((animation, index) => {
          animation.currentTime = times[index] ?? null;
          animation.play();
        });
      };
      // WebKit can deliver transitionrun after a short transition has finished.
      // The marker's turn is committed by its navigation item's placement class.
      const changes = new MutationObserver(capture);
      changes.observe(element, { attributes: true, attributeFilter: ['style'] });
      const item = element.closest('.ui-navigation-item');
      if (item) changes.observe(item, { attributes: true, attributeFilter: ['class'] });
      listener.signal.addEventListener('abort', () => changes.disconnect(), { once: true });
      element.addEventListener('transitionrun', capture, { signal: listener.signal });
      return { frames, listener };
    },
    { property, stops },
  );
  try {
    await trigger();
    await expect.poll(() => sample.evaluate(({ frames }) => frames.length)).toBe(stops.length);
    return await sample.evaluate(({ frames }) => frames);
  } finally {
    await sample.evaluate(({ listener }) => listener.abort());
    await sample.dispose();
  }
}

/** Sample the visible aperture separately from the panel's full-size content. */
export async function sampleOverlayMotion(surface: Locator, trigger: () => Promise<void>) {
  const capture = await surface.evaluateHandle((panel) => {
    const observer = new AbortController();
    const result = new Promise<{
      panel: Element;
      transitions: CSSTransition[];
      times: (CSSNumberish | null)[];
    } | null>((resolve) => {
      const captureTransitions = () => {
        const transitions = panel
          .getAnimations()
          .filter((animation): animation is CSSTransition => animation instanceof CSSTransition);
        if (
          !transitions.some((motion) => motion.transitionProperty === 'clip-path') ||
          !transitions.some((motion) => motion.transitionProperty === 'opacity')
        ) {
          return;
        }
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
  });
  try {
    await trigger();
    const motion = await capture.evaluate(async ({ result }) => {
      const state = await result;
      if (state === null) throw new Error('The anchored reveal did not start');
      const { panel, transitions, times } = state;
      await Promise.all(transitions.map((transition) => transition.ready));
      const boundsAt = (progress: number) => {
        for (const transition of transitions) {
          // Keep dismissal paused while seeking the geometry on the real surface.
          if (!['clip-path', 'translate', 'scale'].includes(transition.transitionProperty))
            continue;
          transition.currentTime = Number(transition.effect?.getTiming().duration) * progress;
        }
        const box = panel.getBoundingClientRect();
        const clip = getComputedStyle(panel).clipPath.match(
          /^inset\(([^)]+?)(?: round .*)?\)$/,
        )?.[1];
        if (!clip) throw new Error('The reveal lost its clip');
        const [top = 0, right = top, bottom = top, left = right] = clip
          .split(/\s+/)
          .map((length) => Math.max(0, Number.parseFloat(length)));
        return {
          x: box.x + left,
          y: box.y + top,
          width: box.width - left - right,
          height: box.height - top - bottom,
          contentY: box.y,
          contentWidth: box.width,
          contentHeight: box.height,
        };
      };
      const from = boundsAt(0);
      // A short strip finishes uncovering its content before its shadow. Sample
      // near both ends as well as halfway through the travel.
      const early = boundsAt(0.2);
      const middle = boundsAt(0.5);
      const late = boundsAt(0.8);
      const to = boundsAt(1);
      for (const [index, transition] of transitions.entries()) {
        transition.currentTime = times[index] ?? null;
        transition.play();
      }
      return { from, early, middle, late, to };
    });
    for (const frame of [motion.from, motion.early, motion.late, motion.to]) {
      expect(frame.contentWidth).toBeCloseTo(motion.middle.contentWidth, 1);
      expect(frame.contentHeight).toBeCloseTo(motion.middle.contentHeight, 1);
    }
    return motion;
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
