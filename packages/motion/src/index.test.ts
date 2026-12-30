import { afterEach, expect, test } from 'bun:test';
import { cssVariables } from '@neoverse-ui/tokens';

import {
  animateAppearanceChange,
  motionDistances,
  motionDurations,
  motionEasings,
  motionRoles,
  observePresenceExit,
  prefersReducedMotion,
  presenceDataAttribute,
  presenceFallbackAttribute,
  presenceFallbacks,
  presenceReplayAttribute,
  presenceStagger,
  presenceVanishClassName,
  presenceVariants,
  replayPresence,
  startViewTransition,
  syncCaretFlight,
  syncInputCaret,
} from './index.js';
import {
  type AnimatedElement,
  closeMotionDom,
  motionDom,
  pendingFrames,
} from './motion.test-support.js';

afterEach(closeMotionDom);

test('matches JavaScript timing and travel defaults to the published tokens', async () => {
  const css = await Bun.file(new URL(import.meta.resolve('@neoverse-ui/tokens/css'))).text();
  for (const [name, duration] of Object.entries(motionDurations)) {
    expect(css).toContain(`--neoverse-motion-duration-${name}: ${duration};`);
  }
  for (const [name, easing] of Object.entries(motionEasings)) {
    expect(css).toContain(`--neoverse-motion-easing-${name}: ${easing};`);
  }
  expect(motionDistances).toEqual(cssVariables.motion.distance);
});

test('backs motion roles and presence presets with the shared stylesheet', async () => {
  const css = await Bun.file(new URL('./motion.css', import.meta.url)).text();
  for (const { duration, easing } of Object.values(motionRoles)) {
    expect(css).toContain(`${duration}: var(`);
    expect(css).toContain(`${easing}: var(`);
  }
  for (const variant of presenceVariants) {
    if (variant !== 'fade') expect(css).toContain(`[${presenceDataAttribute}='${variant}']`);
  }
  for (const fallback of presenceFallbacks) {
    expect(css).toContain(`[${presenceFallbackAttribute}='${fallback}']`);
  }
});

function vanish(playState = 'running') {
  return Object.assign(new window.EventTarget(), {
    animationName: presenceVanishClassName,
    playState,
  });
}

test('presence exits finish only after all current vanish animations settle', () => {
  const { document } = motionDom();
  const short = vanish();
  const long = vanish();
  const element = document.createElement('div');
  Object.defineProperty(element, 'getAnimations', {
    value: () => [short, long, vanish('finished')],
  });
  let exits = 0;
  observePresenceExit(element, () => exits++);

  short.dispatchEvent(new Event('finish'));
  short.dispatchEvent(new Event('cancel'));
  expect(exits).toBe(0);
  expect(element.hasAttribute('inert')).toBe(true);
  long.dispatchEvent(new Event('cancel'));
  expect(exits).toBe(1);
  expect(element.hasAttribute('inert')).toBe(false);
});

test('presence skips hidden and reduced-motion exits without touching existing inert', () => {
  const { document, media } = motionDom();
  const element = document.createElement('div');
  element.setAttribute('inert', '');
  const exit = vanish();
  Object.defineProperty(element, 'getAnimations', { value: () => [exit] });
  let exits = 0;
  const dispose = observePresenceExit(element, () => exits++);
  dispose?.();
  expect(element.hasAttribute('inert')).toBe(true);
  media.matches = true;
  observePresenceExit(element, () => exits++);
  expect(exits).toBe(1);
  media.matches = false;
  Object.defineProperty(document, 'hidden', { value: true });
  observePresenceExit(element, () => exits++);
  expect(exits).toBe(2);
  exit.dispatchEvent(new Event('finish'));
  expect(exits).toBe(2);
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

test('replayPresence pins and releases the enter frame once per request', () => {
  const { win, document } = motionDom();
  const frames = pendingFrames(win);
  const element = document.createElement('div');
  let reflows = 0;
  Object.defineProperty(element, 'offsetWidth', { get: () => ++reflows });
  replayPresence(element);
  expect(element.getAttribute(presenceReplayAttribute)).toBe('from');
  expect(reflows).toBe(1);
  expect(frames.size).toBe(1);
  replayPresence(element);
  expect(element.getAttribute(presenceReplayAttribute)).toBe('from');
  expect(frames.size).toBe(1);
  frames.values().next().value?.(0);
  expect(element.hasAttribute(presenceReplayAttribute)).toBe(false);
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
  const { win, document, media, replace } = motionDom();
  const root = document.documentElement;
  const menu = document.body.appendChild(document.createElement('button'));
  const point = { x: 0, y: 75.625 };
  menu.remove();
  let masks = true;
  replace(win, 'scrollY', 450);
  replace(win, 'CSS', { registerProperty: () => undefined, supports: () => masks });
  let modified = false;
  const added = new win.MutationObserver(() => {
    modified = true;
  });
  added.observe(document.body, { childList: true, subtree: true });
  let captures = 0;
  replace(document, 'getAnimations', () => []);
  replace(document, 'startViewTransition', (commit: () => Promise<void>) => {
    captures++;
    const finished = commit();
    return { ready: finished, finished };
  });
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
      { kind: 'theme-reveal', origin, document },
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
  document.body.append(menu);
  menu.getBoundingClientRect = () => new win.DOMRect(10, 10, 40, 24);
  menu.style.visibility = 'hidden';
  expect(await reveal(menu)).toEqual(fade);
  expect(await reveal({ x: Number.NaN, y: 1 })).toEqual(fade);
  masks = false;
  expect(await reveal(point)).toEqual(fade);
  const before = captures;
  media.matches = true;
  expect(await reveal(point)).toEqual([[null, '', '']]);
  expect(captures).toBe(before);
});

test('theme reveal expands from the center and cuts out a retargeted segmented control', async () => {
  const { win, document, replace } = motionDom();
  const root = document.documentElement;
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
  let currentPalette = 'light';
  pendingFrames(win);
  replace(win, 'innerWidth', 1280);
  replace(win, 'innerHeight', 800);
  replace(win, 'CSS', { registerProperty: () => undefined });
  replace(win, 'KeyframeEffect', FakeKeyframeEffect);
  replace(win, 'getComputedStyle', () => ({ borderTopLeftRadius: '9999px' }));
  replace(document, 'getAnimations', () => [animation]);
  replace(document, 'startViewTransition', (commit: () => Promise<void>) => {
    void commit();
    return { ready: ready.promise, finished: finished.promise, skipTransition: finished.resolve };
  });

  const control = document.body.appendChild(document.createElement('div'));
  control.className = 'ui-segmented-control';
  control.setAttribute('data-playground-theme-control', 'segments');
  control.getBoundingClientRect = () => new win.DOMRect(820, 24, 108, 32);
  const makeButton = (left: number) => {
    const button = control.appendChild(document.createElement('button'));
    button.setAttribute('role', 'radio');
    button.getBoundingClientRect = () => new win.DOMRect(left, 24, 32, 32);
    return button;
  };
  const lightButton = makeButton(856);
  const darkButton = makeButton(891);
  const select = (next: string, origin: HTMLElement) =>
    animateAppearanceChange(
      () => {
        currentPalette = next;
      },
      { kind: 'theme-reveal', origin, document, theme: { current: () => currentPalette, next } },
    );

  const first = select('dark', darkButton);
  expect(root.style.getPropertyValue('--neoverse-appearance-reveal-center')).toBe('907px 40px');
  expect(root.hasAttribute('data-neoverse-appearance-cutout')).toBe(false);
  ready.resolve();
  await Promise.resolve();

  const reversed = select('light', lightButton);
  expect(root.hasAttribute('data-neoverse-appearance-cutout')).toBe(true);
  expect(root.style.getPropertyValue('--neoverse-appearance-cutout-position')).toBe('820px 24px');
  expect(root.style.getPropertyValue('--neoverse-appearance-cutout-size')).toBe('108px 32px');
  expect(root.style.getPropertyValue('--neoverse-appearance-cutout-mask')).toContain(
    'rx%3D%2216%22',
  );
  const mirror = document.querySelector('[data-neoverse-appearance-mirror="theme-reveal"]');
  expect(mirror?.getAttribute('aria-hidden')).toBe('true');
  expect(mirror?.hasAttribute('inert')).toBe(true);
  expect(document.querySelectorAll('[data-playground-theme-control="segments"]')).toHaveLength(1);

  // Advancing back to the originally captured dark button releases the cutout and mirror.
  const resumed = select('dark', darkButton);
  expect(root.hasAttribute('data-neoverse-appearance-cutout')).toBe(false);
  expect(document.querySelector('[data-neoverse-appearance-mirror]')).toBeNull();
  finished.resolve();
  await Promise.all([first, reversed, resumed]);
  expect(root.hasAttribute('data-neoverse-appearance-cutout')).toBe(false);
  expect(document.querySelector('[data-neoverse-appearance-mirror]')).toBeNull();
  expect(root.style.getPropertyValue('--neoverse-appearance-cutout-mask')).toBe('');
  expect(root.style.getPropertyValue('--neoverse-appearance-reveal-center')).toBe('');
});

function focusedInput(type: string, value: string) {
  const { win, document } = motionDom();
  const input = document.body.appendChild(document.createElement('input'));
  input.type = type;
  input.value = value;
  input.focus();
  return { win, input };
}

test('number caret keeps a displayed decimal point without changing the submitted value', () => {
  const { win, input } = focusedInput('number', '12');
  const start = syncInputCaret(input);
  const dot = new win.InputEvent('input', { inputType: 'insertText', data: '.' });
  const draft = syncInputCaret(input, start, dot);
  expect(draft?.text).toBe('12.');
  expect(draft?.index).toBe(3);
  expect(input.value).toBe('12');
  expect(syncInputCaret(input, draft)?.text).toBe('12.');
  input.value = '13';
  const step = syncInputCaret(input, draft, new Event('input'));
  expect(step?.text).toBe('13');
  expect(step?.index).toBe(2);
});

test('email caret handles repeated letters, forward delete and a canceled navigation key', () => {
  const { win, input } = focusedInput('email', 'aaa@example.org');
  syncInputCaret(input, null, new win.KeyboardEvent('keydown', { key: 'Home' }));
  expect(syncInputCaret(input)?.index).toBe(0);
  const move = new win.KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true });
  syncInputCaret(input, null, move);
  expect(syncInputCaret(input)?.index).toBe(1);
  syncInputCaret(input, null, move);
  move.preventDefault();
  expect(syncInputCaret(input)?.index).toBe(1);
  input.value = 'aaaa@example.org';
  const insert = new win.InputEvent('input', { inputType: 'insertText', data: 'a' });
  expect(syncInputCaret(input, null, insert)?.index).toBe(2);
  input.value = 'aaa@example.org';
  const remove = new win.InputEvent('input', { inputType: 'deleteContentForward' });
  expect(syncInputCaret(input, null, remove)?.index).toBe(2);
  expect(input.type).toBe('email');
});

test('password caret snapshots never retain the native value or an earlier clear prefix', () => {
  const { document } = motionDom();
  const input = document.createElement('input');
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
});

test('caret flight stays in layout pixels when preview zoom magnifies the control', () => {
  const { win, document } = motionDom();
  const frame = document.body.appendChild(document.createElement('span'));
  frame.className = 'ui-input-caret';
  const glyph = frame.appendChild(document.createElement('span'));
  glyph.className = 'ui-input-caret__glyph';
  // Rects are magnified 1.5x while the frame keeps its 500 x 40 layout size.
  frame.getBoundingClientRect = () => new win.DOMRect(0, 0, 750, 60);
  Object.defineProperties(frame, { offsetWidth: { value: 500 }, offsetHeight: { value: 40 } });
  let left = 100;
  glyph.getBoundingClientRect = () => new win.DOMRect(left * 1.5, 11.25 * 1.5, 3, 26.25);
  syncCaretFlight(glyph, 'neoverse', false);
  expect(frame.querySelector('.ui-caret-flight')).toBeNull();
  left = 12;
  syncCaretFlight(glyph, 'neoverse', false);
  const frames = frame.querySelector<AnimatedElement>('.ui-caret-flight')?.animations[0]?.keyframes;
  expect(frames).toHaveLength(13);
  expect(frames?.[0]?.clipPath).toBe(
    'polygon(100px 11.25px, 102px 11.25px, 102px 11.25px, 102px 28.75px, 102px 28.75px, 100px 28.75px, 100px 28.75px, 100px 11.25px)',
  );
});
