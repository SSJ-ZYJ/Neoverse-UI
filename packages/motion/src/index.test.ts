import { expect, test } from 'bun:test';
import { Window } from 'happy-dom';

import {
  animateAppearanceChange,
  motionDistances,
  motionDurations,
  motionEasings,
  motionRoles,
  observePresenceExit,
  prefersReducedMotion,
  presenceClassNames,
  presenceDataAttribute,
  presenceFallbackAttribute,
  presenceFallbacks,
  presenceLayerClassName,
  presenceOriginAttribute,
  presenceReplayAttribute,
  presenceStagger,
  presenceTransitionName,
  presenceVanishClassName,
  presenceVariants,
  replayPresence,
  startViewTransition,
  syncCaretFlight,
  syncInputCaret,
} from './index.js';

test('exposes the canonical Motion durations and easings', () => {
  expect(motionDurations).toEqual({
    fast: '140ms',
    standard: '240ms',
    expressive: '420ms',
  });
  expect(motionEasings).toEqual({
    linear: 'linear',
    standard: 'cubic-bezier(0.22, 1, 0.36, 1)',
    emphasized: 'cubic-bezier(0.16, 1, 0.3, 1)',
    accelerate: 'cubic-bezier(0.5, 0, 0.75, 0)',
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  });
});

test('exposes semantic motion roles used by shared components', () => {
  expect(motionRoles).toEqual({
    feedback: {
      duration: '--neoverse-motion-feedback-duration',
      easing: '--neoverse-motion-feedback-easing',
    },
    state: {
      duration: '--neoverse-motion-state-duration',
      easing: '--neoverse-motion-state-easing',
    },
    spatial: {
      duration: '--neoverse-motion-spatial-duration',
      easing: '--neoverse-motion-spatial-easing',
    },
    enter: {
      duration: '--neoverse-motion-enter-duration',
      easing: '--neoverse-motion-enter-easing',
    },
    exit: {
      duration: '--neoverse-motion-exit-duration',
      easing: '--neoverse-motion-exit-easing',
    },
  });
});

test('exposes the shared presence contract', () => {
  expect(presenceVariants).toEqual([
    'fade',
    'rise',
    'sink',
    'pop',
    'veil',
    'bloom',
    'haze',
    'sway',
    'spring',
    'slide-start',
    'slide-end',
  ]);
  expect(presenceFallbacks).toEqual(['no-filter', 'fade-only']);
  expect(presenceFallbackAttribute).toBe('data-neoverse-motion-fallback');
  expect(presenceTransitionName).toBe('nv');
  expect(presenceDataAttribute).toBe('data-neoverse-motion');
  expect(presenceOriginAttribute).toBe('data-neoverse-motion-origin');
  expect(presenceClassNames).toEqual({
    enterFrom: 'nv-enter-from',
    enterActive: 'nv-enter-active',
    enterTo: 'nv-enter-to',
    leaveFrom: 'nv-leave-from',
    leaveActive: 'nv-leave-active',
    leaveTo: 'nv-leave-to',
    move: 'nv-move',
  });
  expect(presenceLayerClassName).toBe('nv-presence');
});

test('presence exits finish only after all current vanish animations settle', async () => {
  const browser = new Window();
  const short = Object.assign(new EventTarget(), {
    animationName: presenceVanishClassName,
    playState: 'running',
  });
  const long = Object.assign(new EventTarget(), {
    animationName: presenceVanishClassName,
    playState: 'running',
  });
  const finished = { animationName: presenceVanishClassName, playState: 'finished' };
  const element = browser.document.createElement('div') as unknown as Element;
  Object.defineProperty(element, 'getAnimations', { value: () => [short, long, finished] });
  let exits = 0;
  observePresenceExit(element, () => exits++);

  short.dispatchEvent(new Event('finish'));
  short.dispatchEvent(new Event('cancel'));
  expect(exits).toBe(0);
  expect(element.hasAttribute('inert')).toBe(true);
  long.dispatchEvent(new Event('cancel'));
  expect(exits).toBe(1);
  expect(element.hasAttribute('inert')).toBe(false);
  await browser.happyDOM.close();
});

test('presence skips hidden and reduced-motion exits without touching existing inert', async () => {
  const browser = new Window();
  const element = browser.document.createElement('div') as unknown as Element;
  element.setAttribute('inert', '');
  const exit = Object.assign(new EventTarget(), {
    animationName: presenceVanishClassName,
    playState: 'running',
  });
  Object.defineProperty(element, 'getAnimations', { value: () => [exit] });
  let exits = 0;
  try {
    const dispose = observePresenceExit(element, () => exits++);
    dispose?.();
    expect(element.hasAttribute('inert')).toBe(true);
    let reduced = true;
    Object.defineProperty(browser, 'matchMedia', { value: () => ({ matches: reduced }) });
    observePresenceExit(element, () => exits++);
    expect(exits).toBe(1);
    reduced = false;
    Object.defineProperty(browser.document, 'hidden', { value: true });
    observePresenceExit(element, () => exits++);
    expect(exits).toBe(2);
    exit.dispatchEvent(new Event('finish'));
    expect(exits).toBe(2);
  } finally {
    await browser.happyDOM.close();
  }
});

test('exposes the travel distance tokens', () => {
  expect(motionDistances).toEqual({
    near: '--neoverse-motion-distance-near',
    mid: '--neoverse-motion-distance-mid',
    far: '--neoverse-motion-distance-far',
  });
});

test('stagger caps the delay so long lists never queue forever', () => {
  expect(presenceStagger(0)).toEqual({});
  expect(presenceStagger(2, { step: 40 })).toEqual({ '--neoverse-motion-enter-delay': '80ms' });
  expect(presenceStagger(50, { step: 40, max: 12 })).toEqual({
    '--neoverse-motion-enter-delay': '480ms',
  });
});

test('prefersReducedMotion reports false without a media query', () => {
  expect(prefersReducedMotion()).toBe(false);
});

test('startViewTransition applies the update when the API is unavailable', async () => {
  let applied = false;
  await startViewTransition(() => {
    applied = true;
  });
  expect(applied).toBe(true);
});

type FakeGlobal = Record<string, unknown>;

function createFakeRootElement(): {
  setAttribute: (name: string) => void;
  removeAttribute: (name: string) => void;
  hasAttribute: (name: string) => boolean;
} {
  const attributes = new Set<string>();
  return {
    setAttribute: (name) => attributes.add(name),
    removeAttribute: (name) => attributes.delete(name),
    hasAttribute: (name) => attributes.has(name),
  };
}

async function withFakeDom(
  dom: { matchMediaMatches: boolean; startViewTransition?: (...args: never[]) => unknown },
  run: (root: ReturnType<typeof createFakeRootElement>) => Promise<void> | void,
): Promise<void> {
  const globals = globalThis as FakeGlobal;
  const originalDocument = globals.document;
  const originalWindow = globals.window;
  const root = createFakeRootElement();
  const documentStub = {
    startViewTransition: dom.startViewTransition,
    documentElement: root,
    querySelector: () => null,
  };
  const windowStub = {
    matchMedia: (query: string) => ({
      matches: dom.matchMediaMatches && query === '(prefers-reduced-motion: reduce)',
    }),
  };

  globals.document = documentStub;
  globals.window = windowStub;

  try {
    await run(root);
  } finally {
    globals.document = originalDocument;
    globals.window = originalWindow;
  }
}

test('startViewTransition applies the update directly under reduced motion', async () => {
  await withFakeDom(
    {
      matchMediaMatches: true,
      startViewTransition: () => {
        throw new Error('startViewTransition must not run under reduced motion');
      },
    },
    async () => {
      let applied = false;
      await startViewTransition(() => {
        applied = true;
      });
      expect(applied).toBe(true);
    },
  );
});

test('startViewTransition interrupts the running transition when called again', async () => {
  await withFakeDom({ matchMediaMatches: false }, async (root) => {
    const dom = globalThis as FakeGlobal;
    const makeTransition = () => {
      const finished = Promise.withResolvers<void>();
      return {
        finished: finished.promise,
        resolve: () => finished.resolve(),
        skipped: false,
        skipTransition: function () {
          this.skipped = true;
          this.resolve();
        },
      };
    };
    let created = 0;
    const created2 = new Map<number, ReturnType<typeof makeTransition>>();
    (dom.document as FakeGlobal).startViewTransition = (update: () => Promise<void>) => {
      void update();
      created += 1;
      const transition = makeTransition();
      created2.set(created, transition);
      return transition;
    };

    const first = startViewTransition(() => undefined);
    const second = startViewTransition(() => undefined);
    expect(created2.get(1)?.skipped).toBe(true);

    created2.get(2)?.resolve();
    await Promise.all([first, second]);
    expect(root.hasAttribute('data-neoverse-view-transitioning')).toBe(false);
  });
});

test('replayPresence pins and releases the enter frame once per request', () => {
  const frames = new Map<number, () => void>();
  let nextFrame = 0;
  let reflows = 0;
  const view = {
    requestAnimationFrame: (callback: () => void) => {
      nextFrame += 1;
      frames.set(nextFrame, callback);
      return nextFrame;
    },
    cancelAnimationFrame: (id: number) => {
      frames.delete(id);
    },
  };
  const attributes = new Map<string, string>();
  const element = {
    get offsetWidth() {
      reflows += 1;
      return 120;
    },
    ownerDocument: { defaultView: view },
    setAttribute: (name: string, value: string) => {
      attributes.set(name, value);
    },
    removeAttribute: (name: string) => {
      attributes.delete(name);
    },
  } as unknown as HTMLElement;

  replayPresence(element);
  expect(attributes.get(presenceReplayAttribute)).toBe('from');
  expect(reflows).toBe(1);
  expect(frames.size).toBe(1);

  replayPresence(element);
  expect(attributes.get(presenceReplayAttribute)).toBe('from');
  expect(frames.size).toBe(1);

  const callback = [...frames.values()][0];
  if (callback === undefined) throw new Error('A release frame must be scheduled');
  callback();
  expect(attributes.has(presenceReplayAttribute)).toBe(false);
});

test('replayPresence does nothing without a browsing context', () => {
  const element = {
    ownerDocument: { defaultView: null },
    setAttribute: () => {
      throw new Error('No attribute should be written without a window');
    },
  } as unknown as HTMLElement;
  expect(() => replayPresence(element)).not.toThrow();
});

test('a closed menu reveals at its saved viewport point without mounting another trigger', async () => {
  const win = new Window();
  try {
    const doc = win.document as unknown as Document;
    const root = doc.documentElement;
    const menu = doc.createElement('button');
    doc.body.append(menu);
    const point = { x: 0, y: 75.625 };
    menu.remove();
    let reduced = false;
    let masks = true;
    Object.defineProperties(win, {
      scrollY: { value: 450 },
      CSS: { value: { registerProperty: () => undefined, supports: () => masks } },
      matchMedia: { value: () => Object.assign(new win.EventTarget(), { matches: reduced }) },
    });
    let modified = false;
    const added = new win.MutationObserver(() => {
      modified = true;
    });
    added.observe(win.document.body, { childList: true, subtree: true });
    let captures = 0;
    (doc as unknown as FakeGlobal).getAnimations = () => [];
    (doc as unknown as FakeGlobal).startViewTransition = (commit: () => Promise<void>) => {
      captures++;
      const finished = commit();
      return { ready: finished, finished };
    };
    const reveal = async (origin: Element | typeof point) => {
      const snapshots: (string | null)[][] = [];
      await animateAppearanceChange(
        () => {
          snapshots.push([
            root.getAttribute('data-neoverse-appearance-motion'),
            root.style.getPropertyValue('--neoverse-appearance-reveal-center'),
            root.style.getPropertyValue('--neoverse-appearance-reveal-radius'),
          ]);
        },
        { kind: 'theme-reveal', origin, document: doc },
      );
      expect(root.style.getPropertyValue('--neoverse-appearance-reveal-center')).toBe('');
      expect(root.style.getPropertyValue('--neoverse-appearance-reveal-radius')).toBe('');
      return snapshots;
    };
    const radius = Math.ceil(Math.hypot(win.innerWidth, win.innerHeight - point.y));
    expect(await reveal(point)).toEqual([['theme-reveal', '0px 75.625px', `${radius}px`]]);
    expect(modified).toBe(false);
    expect(added.takeRecords()).toEqual([]);
    added.disconnect();
    const fade = [['theme-fade', '', '']];
    expect(await reveal(menu)).toEqual(fade);
    doc.body.append(menu);
    menu.getBoundingClientRect = () => new win.DOMRect(10, 10, 40, 24);
    menu.style.visibility = 'hidden';
    expect(await reveal(menu)).toEqual(fade);
    expect(await reveal({ x: Number.NaN, y: 1 })).toEqual(fade);
    masks = false;
    expect(await reveal(point)).toEqual(fade);
    const before = captures;
    reduced = true;
    expect(await reveal(point)).toEqual([[null, '', '']]);
    expect(captures).toBe(before);
  } finally {
    win.close();
  }
});

test('animateAppearanceChange expands from the origin center and cuts out a retargeted segmented control', async () => {
  const win = new Window();
  try {
    const doc = win.document as unknown as Document;
    const root = doc.documentElement;
    class FakeKeyframeEffect {
      readonly pseudoElement = '::view-transition-old(root)';
      getComputedTiming() {
        return { endTime: 640 };
      }
    }
    const animation = {
      animationName: 'nv-theme-reveal',
      effect: new FakeKeyframeEffect(),
      currentTime: 200,
      pause: () => undefined,
    };
    const ready = Promise.withResolvers<void>();
    const finished = Promise.withResolvers<void>();
    const frames = new Map<number, (now: number) => void>();
    let frameId = 0;
    let currentPalette = 'light';

    Object.defineProperty(win, 'innerWidth', { configurable: true, value: 1280 });
    Object.defineProperty(win, 'innerHeight', { configurable: true, value: 800 });
    Object.defineProperty(win, 'CSS', {
      configurable: true,
      value: { registerProperty: () => undefined },
    });
    Object.defineProperty(win, 'KeyframeEffect', {
      configurable: true,
      value: FakeKeyframeEffect,
    });
    Object.defineProperty(win, 'matchMedia', {
      configurable: true,
      value: () => ({
        matches: false,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    });
    Object.defineProperty(win, 'getComputedStyle', {
      configurable: true,
      value: () => ({ borderTopLeftRadius: '9999px' }),
    });
    Object.defineProperty(win, 'requestAnimationFrame', {
      configurable: true,
      value: (cb: (now: number) => void) => {
        frameId += 1;
        frames.set(frameId, cb);
        return frameId;
      },
    });
    Object.defineProperty(win, 'cancelAnimationFrame', {
      configurable: true,
      value: (id: number) => {
        frames.delete(id);
      },
    });
    (doc as unknown as FakeGlobal).getAnimations = () => [animation];
    (doc as unknown as FakeGlobal).startViewTransition = (commit: () => Promise<void>) => {
      void commit();
      return {
        ready: ready.promise,
        finished: finished.promise,
        skipTransition: () => finished.resolve(),
      };
    };

    const control = doc.createElement('div');
    control.className = 'ui-segmented-control';
    control.setAttribute('data-playground-theme-control', 'segments');
    control.getBoundingClientRect = () =>
      ({ left: 820, top: 24, width: 108, height: 32, right: 928, bottom: 56 }) as DOMRect;
    const makeButton = (left: number) => {
      const button = doc.createElement('button');
      button.setAttribute('role', 'radio');
      button.getBoundingClientRect = () =>
        ({ left, top: 24, width: 32, height: 32, right: left + 32, bottom: 56 }) as DOMRect;
      control.append(button);
      return button;
    };
    const lightButton = makeButton(856);
    const darkButton = makeButton(891);
    doc.body.append(control);

    const first = animateAppearanceChange(
      () => {
        currentPalette = 'dark';
      },
      {
        kind: 'theme-reveal',
        origin: darkButton,
        document: doc,
        theme: { current: () => currentPalette, next: 'dark' },
      },
    );
    expect(root.style.getPropertyValue('--neoverse-appearance-reveal-center')).toBe('907px 40px');
    expect(root.hasAttribute('data-neoverse-appearance-cutout')).toBe(false);

    ready.resolve();
    await Promise.resolve();

    const reversed = animateAppearanceChange(
      () => {
        currentPalette = 'light';
      },
      {
        kind: 'theme-reveal',
        origin: lightButton,
        document: doc,
        theme: { current: () => currentPalette, next: 'light' },
      },
    );
    expect(root.hasAttribute('data-neoverse-appearance-cutout')).toBe(true);
    expect(root.style.getPropertyValue('--neoverse-appearance-cutout-position')).toBe('820px 24px');
    expect(root.style.getPropertyValue('--neoverse-appearance-cutout-size')).toBe('108px 32px');
    expect(root.style.getPropertyValue('--neoverse-appearance-cutout-mask')).toContain(
      'rx%3D%2216%22',
    );
    const mirror = doc.querySelector('[data-neoverse-appearance-mirror="theme-reveal"]');
    expect(mirror?.getAttribute('aria-hidden')).toBe('true');
    expect(mirror?.hasAttribute('inert')).toBe(true);
    expect(doc.querySelectorAll('[data-playground-theme-control="segments"]').length).toBe(1);

    // Advancing back to the originally captured dark button releases the cutout and mirror.
    const resumed = animateAppearanceChange(
      () => {
        currentPalette = 'dark';
      },
      {
        kind: 'theme-reveal',
        origin: darkButton,
        document: doc,
        theme: { current: () => currentPalette, next: 'dark' },
      },
    );
    expect(root.hasAttribute('data-neoverse-appearance-cutout')).toBe(false);
    expect(doc.querySelector('[data-neoverse-appearance-mirror]')).toBeNull();

    finished.resolve();
    await Promise.all([first, reversed, resumed]);
    expect(root.hasAttribute('data-neoverse-appearance-cutout')).toBe(false);
    expect(doc.querySelector('[data-neoverse-appearance-mirror]')).toBeNull();
    expect(root.style.getPropertyValue('--neoverse-appearance-cutout-mask')).toBe('');
    expect(root.style.getPropertyValue('--neoverse-appearance-reveal-center')).toBe('');
  } finally {
    win.close();
  }
});

test('number caret keeps a displayed decimal point without changing the submitted value', () => {
  const win = new Window();
  try {
    const doc = win.document as unknown as Document;
    const input = doc.body.appendChild(doc.createElement('input'));
    input.type = 'number';
    input.value = '12';
    input.focus();
    const start = syncInputCaret(input);
    const dot = new win.InputEvent('input', { inputType: 'insertText', data: '.' });
    const draft = syncInputCaret(input, start, dot as unknown as InputEvent);
    expect(draft?.text).toBe('12.');
    expect(draft?.index).toBe(3);
    expect(input.value).toBe('12');
    expect(syncInputCaret(input, draft)?.text).toBe('12.');
    input.value = '13';
    const step = syncInputCaret(input, draft, new win.Event('input') as unknown as Event);
    expect(step?.text).toBe('13');
    expect(step?.index).toBe(2);
  } finally {
    win.close();
  }
});

test('email caret handles repeated letters, forward delete and a canceled navigation key', () => {
  const win = new Window();
  try {
    const doc = win.document as unknown as Document;
    const input = doc.body.appendChild(doc.createElement('input'));
    input.type = 'email';
    input.value = 'aaa@example.org';
    input.focus();
    const home = new win.KeyboardEvent('keydown', { key: 'Home' });
    syncInputCaret(input, null, home as unknown as KeyboardEvent);
    expect(syncInputCaret(input)?.index).toBe(0);
    const move = new win.KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true });
    syncInputCaret(input, null, move as unknown as KeyboardEvent);
    expect(syncInputCaret(input)?.index).toBe(1);
    syncInputCaret(input, null, move as unknown as KeyboardEvent);
    move.preventDefault();
    expect(syncInputCaret(input)?.index).toBe(1);
    input.value = 'aaaa@example.org';
    const insert = new win.InputEvent('input', { inputType: 'insertText', data: 'a' });
    expect(syncInputCaret(input, null, insert as unknown as InputEvent)?.index).toBe(2);
    input.value = 'aaa@example.org';
    const remove = new win.InputEvent('input', { inputType: 'deleteContentForward' });
    expect(syncInputCaret(input, null, remove as unknown as InputEvent)?.index).toBe(2);
    expect(input.type).toBe('email');
  } finally {
    win.close();
  }
});

test('password caret snapshots never retain the native value or an earlier clear prefix', () => {
  const win = new Window();
  try {
    const doc = win.document as unknown as Document;
    const input = doc.createElement('input');
    input.value = 'example';
    input.setSelectionRange(3, 3);
    const plain = syncInputCaret(input);
    input.type = 'password';
    const masked = syncInputCaret(input, plain);
    expect(masked?.text).toMatch(/^[\u2022\u25cf]{7}$/);
    expect(masked?.index).toBe(3);
    expect(JSON.stringify(masked)).not.toContain('example');
    input.setSelectionRange(1, 4);
    expect(syncInputCaret(input, masked)).toBeNull();
    expect(input.value).toBe('example');
  } finally {
    win.close();
  }
});

test('caret flight stays in layout pixels when preview zoom magnifies the control', () => {
  const win = new Window();
  const doc = win.document as unknown as Document;
  const frame = doc.createElement('span');
  frame.className = 'ui-input-caret';
  const glyph = doc.createElement('span');
  glyph.className = 'ui-input-caret__glyph';
  frame.append(glyph);
  doc.body.append(frame);

  // Rects are magnified 1.5x while the frame keeps its 500 x 40 layout size.
  frame.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 750, height: 60, right: 750, bottom: 60 }) as DOMRect;
  Object.defineProperty(frame, 'offsetWidth', { configurable: true, value: 500 });
  Object.defineProperty(frame, 'offsetHeight', { configurable: true, value: 40 });

  let left = 100;
  glyph.getBoundingClientRect = () =>
    ({
      left: left * 1.5,
      top: 11.25 * 1.5,
      width: 3,
      height: 26.25,
      right: left * 1.5 + 3,
      bottom: 11.25 * 1.5 + 26.25,
    }) as DOMRect;

  const frames: Keyframe[] = [];
  const prototype = win.Element.prototype as unknown as { animate: Element['animate'] };
  prototype.animate = ((keyframes: Keyframe[]) => {
    frames.push(...keyframes);
    return {
      cancel: () => undefined,
      effect: { getComputedTiming: () => ({ progress: 0 }) },
    } as unknown as Animation;
  }) as Element['animate'];

  const originalGetComputedStyle = Object.getOwnPropertyDescriptor(globalThis, 'getComputedStyle');
  Object.defineProperty(globalThis, 'getComputedStyle', {
    configurable: true,
    value: () => ({ getPropertyValue: () => '' }),
  });
  try {
    syncCaretFlight(glyph, 'neoverse', false);
    expect(frames).toHaveLength(0);
    left = 12;
    syncCaretFlight(glyph, 'neoverse', false);
  } finally {
    // Restoring only the value would leave a non-writable property behind and
    // break every later test file that assigns getComputedStyle.
    if (originalGetComputedStyle) {
      Object.defineProperty(globalThis, 'getComputedStyle', originalGetComputedStyle);
    } else {
      Reflect.deleteProperty(globalThis, 'getComputedStyle');
    }
    win.close();
  }

  expect(frames).toHaveLength(13);
  expect(frames[0]?.clipPath).toBe(
    'polygon(100px 11.25px, 102px 11.25px, 102px 11.25px, 102px 28.75px, 102px 28.75px, 100px 28.75px, 100px 28.75px, 100px 11.25px)',
  );
});
