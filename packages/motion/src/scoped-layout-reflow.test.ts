import { afterEach, describe, expect, mock, test } from 'bun:test';
import { Window } from 'happy-dom';
import {
  animateAppearanceChange,
  attachScopedLayoutReflow,
  localeGroupAttribute,
  scopedLayoutItemAttribute,
  scopedLayoutStaticAttribute,
} from './index.js';

const windows: Window[] = [];
afterEach(() => {
  while (windows.length > 0) windows.pop()?.close();
});

function createLayout() {
  const win = new Window();
  windows.push(win);
  const media = Object.assign(new EventTarget(), { matches: false });
  Object.defineProperty(win, 'matchMedia', { value: () => media });
  const owner = win.document.createElement('div');
  owner.style.setProperty('--neoverse-motion-spatial-duration', '240ms');
  owner.style.setProperty('--neoverse-motion-spatial-easing', 'linear');
  win.document.body.append(owner);
  let left = 20;
  let width = 120;
  Object.defineProperty(owner, 'animate', { value: mock() });
  Object.defineProperty(owner, 'getBoundingClientRect', {
    value: () => new win.DOMRect(left, 0, width, 120),
  });

  function add(x: number, selected = true) {
    const node = win.document.createElement('button');
    if (selected) node.setAttribute(scopedLayoutItemAttribute, '');
    owner.append(node);
    let animationShift = 0;
    let finish: () => void = () => undefined;
    const animation = {
      cancel: mock(() => {
        animationShift = 0;
      }),
      finished: new Promise<void>((resolve) => {
        finish = resolve;
      }),
    };
    const animate = mock((_frames: Keyframe[], _options: KeyframeAnimationOptions) => animation);
    Object.defineProperty(node, 'animate', { value: animate });
    Object.defineProperty(node, 'getBoundingClientRect', {
      value: () => new win.DOMRect(left + x + animationShift, 0, 20, 20),
    });
    return {
      node,
      animate,
      animation,
      finish,
      move: (next: number) => {
        x = next;
      },
      shift: (next: number) => {
        animationShift = next;
      },
    };
  }

  const prior = globalThis.getComputedStyle;
  globalThis.getComputedStyle = win.getComputedStyle.bind(
    win,
  ) as unknown as typeof getComputedStyle;
  const motion = attachScopedLayoutReflow(owner as unknown as HTMLElement);
  function dispose() {
    motion.dispose();
    globalThis.getComputedStyle = prior;
  }

  return {
    win,
    owner,
    motion,
    media,
    add,
    dispose,
    moveOwner: (next: number) => {
      left = next;
    },
    resizeOwner: (next: number) => {
      width = next;
    },
  };
}

test('a locale group moves retained children after the render and respects static siblings', async () => {
  const { owner, add, win, dispose } = createLayout();
  try {
    const document = win.document as unknown as Document;
    Object.defineProperty(document, 'startViewTransition', { value: undefined });
    owner.setAttribute(localeGroupAttribute, '');
    const retained = add(20, false);
    const fixed = add(40, false);
    fixed.node.setAttribute(scopedLayoutStaticAttribute, '');
    const removed = add(60, false);
    const rendered = Promise.withResolvers<void>();
    const result = animateAppearanceChange(
      async () => {
        await rendered.promise;
        retained.move(80);
        fixed.move(100);
        removed.node.remove();
      },
      { document, kind: 'locale' },
    );
    expect(retained.animate).not.toHaveBeenCalled();
    rendered.resolve();
    retained.finish();
    await result;
    expect(retained.animate.mock.calls[0]?.[0]).toEqual([
      { translate: '-60px 0px' },
      { translate: '0px 0px' },
    ]);
    expect(retained.animation.cancel).toHaveBeenCalledTimes(1);
    expect(fixed.animate).not.toHaveBeenCalled();
    expect(removed.animate).not.toHaveBeenCalled();
  } finally {
    dispose();
  }
});

describe('attachScopedLayoutReflow', () => {
  test('only translates retained opt-in children, without touching style or rewriting size', async () => {
    const { motion, add, moveOwner, resizeOwner, dispose } = createLayout();
    try {
      const retained = add(10);
      retained.node.style.translate = '2px 3px';
      retained.node.style.transform = 'rotate(5deg)';
      const unselected = add(20, false);
      const leaving = add(30);
      motion.capture();
      leaving.node.remove();
      const entering = add(70);
      retained.move(60);
      unselected.move(70);
      moveOwner(40);
      resizeOwner(200);
      expect(motion.reconcile()).toHaveLength(1);
      expect(retained.animate).toHaveBeenCalledWith(
        [{ translate: '-50px 0px' }, { translate: '0px 0px' }],
        { composite: 'add', duration: 240, easing: 'linear', fill: 'both' },
      );
      expect(retained.node.style.translate).toBe('2px 3px');
      expect(retained.node.style.transform).toBe('rotate(5deg)');
      expect(entering.animate).not.toHaveBeenCalled();
      expect(leaving.animate).not.toHaveBeenCalled();
      expect(unselected.animate).not.toHaveBeenCalled();
      retained.finish();
      await Promise.resolve();
      expect(retained.animation.cancel).toHaveBeenCalledTimes(1);
    } finally {
      dispose();
    }
  });

  test('rapid reversal starts at the visible in-flight position without animating the owner', () => {
    const { motion, add, owner, dispose } = createLayout();
    try {
      const item = add(10);
      motion.capture();
      item.move(90);
      expect(motion.reconcile()).toHaveLength(1);
      item.shift(-45);
      motion.capture();
      item.move(10);
      expect(motion.reconcile()).toHaveLength(1);
      expect(item.animation.cancel).toHaveBeenCalledTimes(1);
      expect(item.animate.mock.calls[1]?.[0]).toEqual([
        { translate: '35px 0px' },
        { translate: '0px 0px' },
      ]);
      expect(owner.animate).not.toHaveBeenCalled();
    } finally {
      dispose();
    }
  });

  test('skips direct, nested, automatic Glass and overlay paint owners', () => {
    const { motion, add, win, dispose } = createLayout();
    try {
      const staticItem = add(0);
      staticItem.node.setAttribute(scopedLayoutStaticAttribute, '');
      const explicit = add(0);
      const explicitGlass = win.document.createElement('span');
      explicitGlass.className = 'material-glass-subtle';
      explicit.node.append(explicitGlass);
      const automatic = add(0);
      const automaticGlass = win.document.createElement('span');
      automaticGlass.className = 'material-role-panel';
      automaticGlass.style.setProperty('--neoverse-glass-tier', 'subtle');
      automatic.node.append(automaticGlass);
      const overlay = add(0);
      const trigger = win.document.createElement('span');
      trigger.setAttribute('aria-haspopup', 'listbox');
      overlay.node.append(trigger);
      const safe = add(0);
      motion.capture();
      for (const item of [staticItem, explicit, automatic, overlay, safe]) item.move(20);
      expect(motion.reconcile()).toHaveLength(1);
      expect(safe.animate).toHaveBeenCalledTimes(1);
      for (const item of [staticItem, explicit, automatic, overlay]) {
        expect(item.animate).not.toHaveBeenCalled();
      }
    } finally {
      dispose();
    }
  });

  test('reduced motion and disposal release active effects and pending snapshots', () => {
    const { motion, add, media, dispose } = createLayout();
    try {
      const item = add(0);
      motion.capture();
      item.move(20);
      expect(motion.reconcile()).toHaveLength(1);
      media.matches = true;
      media.dispatchEvent(new Event('change'));
      expect(item.animation.cancel).toHaveBeenCalledTimes(1);
      motion.capture();
      item.move(40);
      expect(motion.reconcile()).toHaveLength(0);
      media.matches = false;
      motion.capture();
      item.move(60);
      expect(motion.reconcile()).toHaveLength(1);
      dispose();
      expect(item.animation.cancel).toHaveBeenCalledTimes(2);
      motion.capture();
      item.move(80);
      expect(motion.reconcile()).toHaveLength(0);
    } finally {
      dispose();
    }
  });

  test('ignores changed viewport and nonlocal transformed ancestors', () => {
    const { motion, add, win, owner, dispose } = createLayout();
    try {
      const item = add(0);
      motion.capture();
      Object.defineProperty(win, 'innerWidth', { value: 550 });
      item.move(25);
      expect(motion.reconcile()).toHaveLength(0);
      owner.style.scale = '2';
      motion.capture();
      item.move(50);
      expect(motion.reconcile()).toHaveLength(0);
      expect(item.animate).not.toHaveBeenCalled();
    } finally {
      dispose();
    }
  });
});
