import { afterEach, describe, expect, test } from 'bun:test';
import {
  animateAppearanceChange,
  attachScopedLayoutReflow,
  localeGroupAttribute,
  scopedLayoutItemAttribute,
  scopedLayoutStaticAttribute,
} from './index.js';
import { closeMotionDom, motionBox, motionDom, nextFrame } from './motion.test-support.js';

let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  dispose = undefined;
  closeMotionDom();
});

function createLayout() {
  const { win, document, media } = motionDom();
  const owner = motionBox(document.body, 120, 120, 20);
  owner.style.setProperty('--neoverse-motion-spatial-duration', '240ms');
  owner.style.setProperty('--neoverse-motion-spatial-easing', 'linear');
  function add(x: number, selected = true) {
    const node = motionBox(owner, 20, 20, x);
    if (selected) node.setAttribute(scopedLayoutItemAttribute, '');
    node.getBoundingClientRect = () => new win.DOMRect(owner.rect.x + node.rect.x, 0, 20, 20);
    return node;
  }
  const motion = attachScopedLayoutReflow(owner);
  dispose = motion.dispose;
  return { win, owner, motion, media, add };
}

test('a locale group moves retained children after the render and respects static siblings', async () => {
  const { owner, add, win } = createLayout();
  Object.defineProperty(document, 'startViewTransition', { value: undefined });
  owner.setAttribute(localeGroupAttribute, '');
  const retained = add(20, false);
  const fixed = add(40, false);
  fixed.setAttribute(scopedLayoutStaticAttribute, '');
  const removed = add(60, false);
  const rendered = Promise.withResolvers<void>();
  const result = animateAppearanceChange(
    async () => {
      await rendered.promise;
      retained.rect.x = 80;
      fixed.rect.x = 100;
      removed.remove();
    },
    { document, kind: 'locale' },
  );
  expect(retained.animations).toHaveLength(0);
  rendered.resolve();
  await nextFrame(win);
  expect(retained.animations[0]?.keyframes).toEqual([
    { translate: '-60px 0px' },
    { translate: '0px 0px' },
  ]);
  expect(fixed.animations).toHaveLength(0);
  expect(removed.animations).toHaveLength(0);
  retained.animations[0]?.finish();
  await result;
  expect(retained.animations[0]?.canceled).toBe(1);
});

test('a pending locale render holds the fade without blocking browser frames', async () => {
  const { document, win, replace } = motionDom();
  const root = document.documentElement;
  const rendered = Promise.withResolvers<void>();
  const fade = Promise.withResolvers<void>();
  let painting = false;
  replace(document, 'startViewTransition', (commit: () => void | Promise<void>) => {
    const ready = Promise.resolve(commit()).then(() => {
      painting = true;
    });
    return { ready, finished: fade.promise, skipTransition: fade.resolve };
  });
  const change = animateAppearanceChange(() => rendered.promise, { document, kind: 'locale' });
  await nextFrame(win);
  expect(painting).toBe(true);
  expect(root.hasAttribute('data-neoverse-locale-pending')).toBe(true);
  rendered.resolve();
  await nextFrame(win);
  expect(root.hasAttribute('data-neoverse-locale-pending')).toBe(false);
  expect(root.getAttribute('data-neoverse-appearance-motion')).toBe('locale');
  fade.resolve();
  await change;
  expect(root.hasAttribute('data-neoverse-appearance-motion')).toBe(false);
});

test('a failed async locale render releases the snapshot and rejects its caller', async () => {
  const { document, replace } = motionDom();
  const rendered = Promise.withResolvers<void>();
  const fade = Promise.withResolvers<void>();
  replace(document, 'startViewTransition', (commit: () => void) => {
    commit();
    return { ready: Promise.resolve(), finished: fade.promise, skipTransition: fade.resolve };
  });
  const change = animateAppearanceChange(() => rendered.promise, { document, kind: 'locale' });
  rendered.reject(new Error('Language unavailable'));
  await expect(change).rejects.toThrow('Language unavailable');
  expect(document.documentElement.hasAttribute('data-neoverse-locale-pending')).toBe(false);
  expect(document.documentElement.hasAttribute('data-neoverse-appearance-live')).toBe(false);
});

describe('attachScopedLayoutReflow', () => {
  test('only translates retained opt-in children, without rewriting style or size', async () => {
    const { motion, add, owner } = createLayout();
    const retained = add(10);
    retained.style.translate = '2px 3px';
    retained.style.transform = 'rotate(5deg)';
    const unselected = add(20, false);
    const leaving = add(30);
    motion.capture();
    leaving.remove();
    const entering = add(70);
    retained.rect.x = 60;
    unselected.rect.x = 70;
    owner.rect.x = 40;
    owner.rect.width = 200;
    expect(motion.reconcile()).toHaveLength(1);
    const animation = retained.animations[0];
    expect(animation?.keyframes).toEqual([{ translate: '-50px 0px' }, { translate: '0px 0px' }]);
    expect(animation?.options).toEqual({
      composite: 'add',
      duration: 240,
      easing: 'linear',
      fill: 'both',
    });
    expect(retained.style.translate).toBe('2px 3px');
    expect(retained.style.transform).toBe('rotate(5deg)');
    for (const node of [entering, leaving, unselected]) expect(node.animations).toHaveLength(0);
    animation?.finish();
    await Promise.resolve();
    expect(animation?.canceled).toBe(1);
  });

  test('rapid reversal starts at the visible in-flight position without animating the owner', () => {
    const { motion, add, owner, win } = createLayout();
    const item = add(10);
    motion.capture();
    item.rect.x = 90;
    expect(motion.reconcile()).toHaveLength(1);
    const first = item.animations[0];
    item.getBoundingClientRect = () => {
      const shift = first?.canceled ? 0 : -45;
      return new win.DOMRect(owner.rect.x + item.rect.x + shift, 0, 20, 20);
    };
    motion.capture();
    item.rect.x = 10;
    expect(motion.reconcile()).toHaveLength(1);
    expect(first?.canceled).toBe(1);
    expect(item.animations[1]?.keyframes).toEqual([
      { translate: '35px 0px' },
      { translate: '0px 0px' },
    ]);
    expect(owner.animations).toHaveLength(0);
  });

  test('skips direct, nested, automatic Glass and overlay paint owners', () => {
    const { motion, add } = createLayout();
    const fixed = add(0);
    fixed.setAttribute(scopedLayoutStaticAttribute, '');
    const explicit = add(0);
    explicit.innerHTML = '<span class="material-glass-subtle"></span>';
    const automatic = add(0);
    automatic.innerHTML =
      '<span class="material-role-panel" style="--neoverse-glass-tier: subtle"></span>';
    const overlay = add(0);
    overlay.innerHTML = '<span aria-haspopup="listbox"></span>';
    const excluded = [fixed, explicit, automatic, overlay];
    const safe = add(0);
    motion.capture();
    for (const item of [...excluded, safe]) item.rect.x = 20;
    expect(motion.reconcile()).toHaveLength(1);
    expect(safe.animations).toHaveLength(1);
    for (const item of excluded) expect(item.animations).toHaveLength(0);
  });

  test('reduced motion and disposal release active effects and pending snapshots', () => {
    const { motion, add, media } = createLayout();
    const item = add(0);
    function move(x: number) {
      motion.capture();
      item.rect.x = x;
      return motion.reconcile();
    }
    expect(move(20)).toHaveLength(1);
    media.matches = true;
    media.dispatchEvent(new Event('change'));
    expect(item.animations[0]?.canceled).toBe(1);
    expect(move(40)).toHaveLength(0);
    media.matches = false;
    expect(move(60)).toHaveLength(1);
    motion.dispose();
    expect(item.animations[1]?.canceled).toBe(1);
    expect(move(80)).toHaveLength(0);
  });

  test('ignores changed viewport and nonlocal transformed ancestors', () => {
    const { motion, add, win, owner } = createLayout();
    const item = add(0);
    motion.capture();
    Object.defineProperty(win, 'innerWidth', { value: 550 });
    item.rect.x = 25;
    expect(motion.reconcile()).toHaveLength(0);
    owner.style.scale = '2';
    motion.capture();
    item.rect.x = 50;
    expect(motion.reconcile()).toHaveLength(0);
    expect(item.animations).toHaveLength(0);
  });
});
