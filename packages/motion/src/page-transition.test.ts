import { afterEach, expect, mock, test } from 'bun:test';
import {
  isWholePageTransitionVariant,
  pageTransitionAttribute,
  pageTransitionBackgroundAttribute,
  pageTransitionContentAttribute,
  pageTransitionDirectionAttribute,
  pageTransitionMorphAttribute,
  pageTransitionScopeAttribute,
  pageTransitionTargetAttribute,
  pageTransitionVariants,
  startViewTransition,
  stopViewTransition,
  supportsViewTransition,
  viewTransitionAttribute,
} from './index.js';
import { closeMotionDom, motionBox, motionDom, nextFrame } from './motion.test-support.js';

afterEach(() => {
  stopViewTransition();
  closeMotionDom();
});

function setupBrowser({ reducedMotion = false, registerProperty = true, native = true } = {}) {
  const { win, document } = motionDom(reducedMotion);
  const transitions: Array<{
    ready: Promise<void>;
    finished: Promise<void>;
    resolve: () => void;
    skipped: boolean;
    skipTransition: () => void;
  }> = [];
  function capture(update: () => Promise<void> | void) {
    const { promise, resolve } = Promise.withResolvers<void>();
    const entry = {
      ready: Promise.resolve(update()),
      finished: promise,
      resolve,
      skipped: false,
      skipTransition() {
        this.skipped = true;
        resolve();
      },
    };
    transitions.push(entry);
    return entry;
  }
  Object.defineProperty(document, 'startViewTransition', { value: native ? capture : undefined });
  Object.defineProperty(win, 'CSS', {
    value: registerProperty ? { registerProperty: mock() } : {},
  });
  return { win, root: document.documentElement, transitions };
}

function contentSlot(parent = document.body) {
  const content = motionBox(parent, 480, 320);
  content.setAttribute(pageTransitionContentAttribute, '');
  return content;
}

function cover(parent: HTMLElement, key: string) {
  const box = motionBox(parent, 120, 80, 20, 20);
  box.setAttribute(pageTransitionMorphAttribute, key);
  return box;
}

test('distinguishes whole-page transitions from content-only presets', () => {
  expect(pageTransitionVariants.filter(isWholePageTransitionVariant)).toEqual([
    'slide',
    'push',
    'curtain',
    'iris',
    'dissolve',
  ]);
});

test('reports support only when the browser exposes startViewTransition', () => {
  expect(supportsViewTransition()).toBe(false);
  setupBrowser({ native: false });
  expect(supportsViewTransition()).toBe(false);
  setupBrowser();
  expect(supportsViewTransition()).toBe(true);
});

test('applies the update without starting a transition under reduced motion', async () => {
  const { transitions } = setupBrowser({ reducedMotion: true });
  const update = mock(() => undefined);
  await startViewTransition(update);
  expect(update).toHaveBeenCalledTimes(1);
  expect(transitions).toHaveLength(0);
});

test('a second transition interrupts the first and releases the document on completion', async () => {
  const { root, transitions } = setupBrowser();
  const first = startViewTransition(() => undefined);
  const second = startViewTransition(() => undefined);
  expect(transitions[0]?.skipped).toBe(true);
  await first;
  expect(root.hasAttribute(viewTransitionAttribute)).toBe(true);
  transitions[1]?.resolve();
  await second;
  expect(root.hasAttribute(viewTransitionAttribute)).toBe(false);
});

test('sets and cleans up preset, direction, and document scope attributes', async () => {
  const { root, transitions } = setupBrowser();
  const update = mock(() => undefined);
  const pending = startViewTransition(update, { variant: 'push', direction: 'backward' });
  expect(update).toHaveBeenCalledTimes(1);
  expect(root.hasAttribute(viewTransitionAttribute)).toBe(true);
  expect(root.getAttribute(pageTransitionAttribute)).toBe('push');
  expect(root.getAttribute(pageTransitionDirectionAttribute)).toBe('backward');
  expect(root.getAttribute(pageTransitionScopeAttribute)).toBe('document');
  transitions[0]?.resolve();
  await pending;
  expect(root.hasAttribute(viewTransitionAttribute)).toBe(false);
  expect(root.hasAttribute(pageTransitionAttribute)).toBe(false);
  expect(root.hasAttribute(pageTransitionDirectionAttribute)).toBe(false);
  expect(root.hasAttribute(pageTransitionScopeAttribute)).toBe(false);
});

test.each([true, false])(
  'document scope ignores content slots (explicit: %s)',
  async (explicit) => {
    const { root, transitions } = setupBrowser();
    const article = contentSlot();
    const pending = startViewTransition(() => undefined, {
      variant: 'glide',
      scope: 'document',
      contentTarget: explicit ? article : null,
    });
    expect(root.getAttribute(pageTransitionScopeAttribute)).toBe('document');
    expect(article.hasAttribute(pageTransitionTargetAttribute)).toBe(false);
    transitions[0]?.resolve();
    await pending;
  },
);

test('scopes a transition to a container with radius and iris origin coordinates', async () => {
  const { root, transitions } = setupBrowser();
  const stage = motionBox(document.body, 400, 300, 100, 80);
  stage.style.borderRadius = '16px';
  const origin = motionBox(stage, 40, 20, 140, 110);
  const pending = startViewTransition(() => undefined, {
    variant: 'iris',
    direction: 'forward',
    target: stage,
    origin,
  });
  expect(root.getAttribute(pageTransitionScopeAttribute)).toBe('region');
  expect(root.getAttribute(pageTransitionAttribute)).toBe('iris');
  expect(stage.hasAttribute(pageTransitionTargetAttribute)).toBe(true);
  expect(root.style.getPropertyValue('--neoverse-page-transition-radius')).toBe('16px');
  expect(root.style.getPropertyValue('--neoverse-page-origin')).toBe('60px 40px');
  expect(root.style.getPropertyValue('--neoverse-page-reveal-radius')).toBe('429px');
  transitions[0]?.resolve();
  await pending;
  expect(stage.hasAttribute(pageTransitionTargetAttribute)).toBe(false);
  expect(root.style.getPropertyValue('--neoverse-page-transition-radius')).toBe('');
  expect(root.style.getPropertyValue('--neoverse-page-origin')).toBe('');
  expect(root.style.getPropertyValue('--neoverse-page-reveal-radius')).toBe('');
});

for (const [variant, fallback] of [
  ['curtain', 'glide'],
  ['iris', 'depth'],
] as const) {
  test(`${variant} falls back to ${fallback} without CSS.registerProperty`, async () => {
    const { root, transitions } = setupBrowser({ registerProperty: false });
    const pending = startViewTransition(() => undefined, { variant });
    expect(root.getAttribute(pageTransitionAttribute)).toBe(fallback);
    transitions[0]?.resolve();
    await pending;
  });
}

test('runs a non-sticky WAAPI fallback on region targets without startViewTransition', async () => {
  const { win } = setupBrowser({ native: false });
  const target = motionBox(document.body, 320, 200);
  const update = mock(() => undefined);
  const first = startViewTransition(update, { variant: 'veil', target });
  await nextFrame(win);
  expect(update).toHaveBeenCalledTimes(1);
  expect(target.animations).toHaveLength(1);
  expect(target.animations[0]?.options.fill).toBe('none');
  expect(target.animations[0]?.keyframes[0]).toMatchObject({ opacity: 0, filter: 'blur(8px)' });

  const second = startViewTransition(update, { variant: 'curtain', direction: 'forward', target });
  await nextFrame(win);
  expect(update).toHaveBeenCalledTimes(2);
  expect(target.animations[0]?.canceled).toBe(1);
  expect(target.animations).toHaveLength(2);
  expect(target.animations[1]?.keyframes[0]).toEqual({ clipPath: 'inset(0% 100% 0% 0%)' });
  target.animations[1]?.finish();
  await Promise.all([first, second]);
});

test('variant none and stopViewTransition bypass and cancel transitions cleanly', async () => {
  const { root, transitions } = setupBrowser();
  const target = motionBox(document.body, 300, 180);
  const running = startViewTransition(() => undefined, { variant: 'slide', target });
  expect(target.hasAttribute(pageTransitionTargetAttribute)).toBe(true);
  stopViewTransition();
  expect(transitions[0]?.skipped).toBe(true);
  expect(target.hasAttribute(pageTransitionTargetAttribute)).toBe(false);
  expect(root.hasAttribute(viewTransitionAttribute)).toBe(false);
  await running;

  const update = mock(() => undefined);
  await startViewTransition(update, { variant: 'none', target });
  expect(update).toHaveBeenCalledTimes(1);
  expect(transitions).toHaveLength(1);
});

for (const [options, expected] of [
  [{ variant: 'glide' }, 'shared'],
  [{ variant: 'push' }, 'surface'],
  [{ variant: 'glide', background: 'surface' }, 'surface'],
] as const) {
  test(`${options.variant} with ${expected} background snapshots only the intended region`, async () => {
    const { root, transitions } = setupBrowser();
    const stage = motionBox(document.body, 480, 320);
    stage.style.borderRadius = '20px';
    const content = contentSlot(stage);
    const pending = startViewTransition(() => undefined, {
      ...options,
      target: stage,
      contentTarget: content,
    });
    expect(root.getAttribute(pageTransitionBackgroundAttribute)).toBe(expected);
    expect(root.getAttribute(pageTransitionScopeAttribute)).toBe('region');
    expect(content.hasAttribute(pageTransitionTargetAttribute)).toBe(expected === 'shared');
    expect(stage.hasAttribute(pageTransitionTargetAttribute)).toBe(expected === 'surface');
    expect(root.style.getPropertyValue('--neoverse-page-transition-radius')).toBe('20px');
    transitions[0]?.resolve();
    await pending;
    expect(content.hasAttribute(pageTransitionTargetAttribute)).toBe(false);
    expect(stage.hasAttribute(pageTransitionTargetAttribute)).toBe(false);
  });
}

test('morph assigns matched names, deduplicates keys and cleans up after settle', async () => {
  const { root, transitions } = setupBrowser();
  const content = contentSlot();
  const oldHero = cover(content, ' Stage Figure ');
  const duplicate = cover(content, 'stage-figure');
  let newHero: HTMLElement | undefined;
  const pending = startViewTransition(
    () => {
      oldHero.remove();
      duplicate.remove();
      newHero = cover(content, 'stage-figure');
    },
    { variant: 'morph', contentTarget: content },
  );
  expect(root.getAttribute(pageTransitionAttribute)).toBe('morph');
  expect(root.getAttribute(pageTransitionBackgroundAttribute)).toBe('shared');
  await transitions[0]?.ready;
  expect(newHero?.style.getPropertyValue('view-transition-name')).toBe('nv-morph-stage-figure');
  expect(duplicate.style.getPropertyValue('view-transition-name')).toBe('');
  transitions[0]?.resolve();
  await pending;
  expect(newHero?.style.getPropertyValue('view-transition-name')).toBe('');
  expect(root.hasAttribute(pageTransitionAttribute)).toBe(false);
});

test('a keyed morph pairs only the selected work even when the outgoing node is reused', async () => {
  const { transitions } = setupBrowser();
  const outlet = motionBox(document.body);
  const other = cover(outlet, 'work');
  const outgoing = cover(outlet, '作品');
  let incoming: HTMLElement | undefined;
  const pending = startViewTransition(
    () => {
      outgoing.setAttribute(pageTransitionMorphAttribute, 'previous-work');
      incoming = cover(outlet, '作品');
    },
    { variant: 'morph', morphKey: '作品', target: outlet },
  );
  await transitions[0]?.ready;
  expect(outgoing.style.getPropertyValue('view-transition-name')).toBe('');
  expect(other.style.getPropertyValue('view-transition-name')).toBe('');
  expect(incoming?.style.getPropertyValue('view-transition-name')).toMatch(/^nv-morph-/);
  transitions[0]?.resolve();
  await pending;
  expect(incoming?.style.getPropertyValue('view-transition-name')).toBe('');
});

test('morph falls back to non-sticky WAAPI FLIP transforms without View Transitions', async () => {
  const { win } = setupBrowser({ native: false });
  const stage = contentSlot();
  const box = cover(stage, 'figure');
  const grid = new win.DOMRect(200, 40, 100, 100);
  const detail = new win.DOMRect(40, 60, 400, 200);
  let current = grid;
  box.getBoundingClientRect = () => current;
  const options = { variant: 'morph', morphKey: 'figure', contentTarget: stage } as const;
  const pending = startViewTransition(() => {
    current = detail;
  }, options);
  await nextFrame(win);
  expect(box.animations).toHaveLength(1);
  expect(box.animations[0]?.options.fill).toBe('none');
  expect(box.animations[0]?.keyframes[0]).toMatchObject({
    transformOrigin: 'center',
    transform: 'translate3d(10px, -70px, 0) scale(0.5)',
    clipPath: 'inset(0px 100px)',
  });
  const end = { transform: 'none', clipPath: 'inset(0px 0px)' };
  expect(box.animations[0]?.keyframes.at(-1)).toMatchObject(end);
  box.animations[0]?.finish();
  await pending;
  expect(box.style.transform).toBe('');
  expect(box.style.getPropertyValue('clip-path')).toBe('');

  const returning = startViewTransition(
    () => {
      current = grid;
    },
    { ...options, direction: 'backward' },
  );
  await nextFrame(win);
  expect(box.animations[1]?.keyframes[0]).toMatchObject({
    transformOrigin: 'center',
    transform: 'translate3d(-10px, 70px, 0) scale(4)',
    clipPath: 'inset(25px 0px)',
  });
  expect(box.animations[1]?.keyframes.at(-1)).toMatchObject(end);
  stopViewTransition();
  await returning;
  expect(box.style.transform).toBe('');
  expect(box.style.getPropertyValue('clip-path')).toBe('');
});

test.each([true, false])(
  'document height animation requires an explicit resize target: %s',
  async (explicit) => {
    const { transitions } = setupBrowser();
    const stage = motionBox(document.body, 480, 180);
    const pending = startViewTransition(
      () => {
        stage.rect.height = 240;
      },
      {
        variant: 'morph',
        scope: 'document',
        target: stage,
        ...(explicit ? { resizeTarget: stage } : {}),
      },
    );
    await transitions[0]?.ready;
    expect(stage.animations).toHaveLength(explicit ? 1 : 0);
    if (explicit) {
      expect(stage.animations[0]?.keyframes).toEqual([
        { height: '180px', overflow: 'clip' },
        { height: '240px', overflow: 'clip' },
      ]);
      stage.animations[0]?.finish();
    }
    transitions[0]?.resolve();
    await pending;
  },
);
