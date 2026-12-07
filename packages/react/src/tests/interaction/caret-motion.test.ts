import { expect, test } from 'bun:test';

import { slideCaret } from '../../components/motion/caret-motion.js';

type FakeGlyph = Record<string, string>;

function createGlyph(
  left: number,
  bar = 6,
  options: { activeOffset?: number; origin?: number } = {},
): {
  glyph: HTMLElement;
  state: FakeGlyph;
  writes: Array<{ property: string; value: string }>;
  reflows: () => number;
} {
  const style: Record<string, string> = {};
  const writes: Array<{ property: string; value: string }> = [];
  let activeOffset = options.activeOffset ?? 0;
  const origin = options.origin ?? 0;
  const trackedStyle = new Proxy(style, {
    set(target, property, value) {
      if (typeof property === 'string') {
        writes.push({ property, value: String(value) });
        if (property === 'transform' && String(value) === 'none') activeOffset = 0;
      }
      Reflect.set(target, property, value);
      return true;
    },
  });
  let reflows = 0;
  const glyph = {
    getBoundingClientRect: () => ({ left: origin + left + activeOffset, width: bar }),
    closest: () => ({ getBoundingClientRect: () => ({ left: origin }) }),
    get offsetWidth() {
      reflows += 1;
      return 100;
    },
    style: trackedStyle,
  };
  return {
    glyph: glyph as unknown as HTMLElement,
    state: style,
    writes,
    reflows: () => reflows,
  };
}

function withMotionTokens(token: string, run: (timers: Array<() => void>) => void): void {
  const originalStyle = globalThis.getComputedStyle;
  const originalTimer = globalThis.setTimeout;
  const originalClearTimer = globalThis.clearTimeout;
  const timers: Array<() => void> = [];
  Object.defineProperty(globalThis, 'getComputedStyle', {
    configurable: true,
    value: () => ({ getPropertyValue: () => token }),
  });
  Object.defineProperty(globalThis, 'setTimeout', {
    configurable: true,
    value: (callback: () => void) => {
      timers.push(callback);
      return timers.length;
    },
  });
  Object.defineProperty(globalThis, 'clearTimeout', {
    configurable: true,
    value: () => undefined,
  });
  try {
    run(timers);
  } finally {
    Object.defineProperty(globalThis, 'getComputedStyle', {
      configurable: true,
      value: originalStyle,
    });
    Object.defineProperty(globalThis, 'setTimeout', {
      configurable: true,
      value: originalTimer,
    });
    Object.defineProperty(globalThis, 'clearTimeout', {
      configurable: true,
      value: originalClearTimer,
    });
  }
}

test('the first sample records the glyph position without animating', () => {
  const { glyph, state } = createGlyph(120);
  expect(slideCaret(glyph, null, false)).toBe(120);
  expect(state.transform).toBe('');
  expect(state.width).toBe('');
  expect(state.transitionDuration).toBe('');
});

test('a travelled caret glides from the previous position without stretching', () => {
  withMotionTokens('200ms', (timers) => {
    const { glyph, state, writes, reflows } = createGlyph(140);
    slideCaret(glyph, null, false);
    expect(slideCaret(glyph, 100, false)).toBe(140);
    expect(state.width).toBe('');
    expect(state.transform).toBe('');
    expect(state.transitionDuration).toBe('80ms');
    expect(state.animationName).toBe('none');
    expect(reflows()).toBe(1);
    expect(timers).toHaveLength(1);
    expect(writes).toContainEqual({ property: 'transform', value: 'translateX(-40px)' });
    expect(writes.some(({ property, value }) => property === 'width' && value !== '')).toBe(false);

    timers[0]?.();
    expect(state.animationName).toBe('');
  });
});

test('interrupted glides and reversals continue from the live visual pixel', () => {
  withMotionTokens('200ms', () => {
    let layoutLeft = 108;
    let activeOffset = 0;
    let origin = 300;
    const style: Record<string, string> = {};
    const writes: Array<{ property: string; value: string }> = [];
    const glyph = {
      getBoundingClientRect: () => ({ left: origin + layoutLeft + activeOffset, width: 2 }),
      closest: () => ({ getBoundingClientRect: () => ({ left: origin }) }),
      get offsetWidth() {
        return 100;
      },
      style: new Proxy(style, {
        set(target, property, value) {
          if (typeof property === 'string') {
            writes.push({ property, value: String(value) });
            if (property === 'transform' && String(value) === 'none') activeOffset = 0;
          }
          Reflect.set(target, property, value);
          return true;
        },
      }),
    } as unknown as HTMLElement;

    let previous = slideCaret(glyph, null, false);
    expect(previous).toBe(108);

    // Mid-flight moving right from 100 -> 108 (currently visually at 105, activeOffset = -3),
    // then advancing to 116 while the page also shifted horizontally (origin = 420).
    layoutLeft = 116;
    activeOffset = -3;
    origin = 420;
    writes.length = 0;
    previous = slideCaret(glyph, previous, false);
    expect(previous).toBe(116);
    expect(writes).toContainEqual({ property: 'transform', value: 'translateX(-11px)' });

    // Mid-flight reversal: moving towards 116 (currently visually at 112, activeOffset = -4),
    // then moving back to 108 -> glides smoothly from 112 to 108 (+4px), never backwards.
    layoutLeft = 108;
    activeOffset = -4;
    writes.length = 0;
    previous = slideCaret(glyph, previous, false);
    expect(previous).toBe(108);
    expect(writes).toContainEqual({ property: 'transform', value: 'translateX(4px)' });
  });
});

test('small movements stay in the shared transition path without starting a glide', () => {
  const { glyph, state } = createGlyph(100);
  slideCaret(glyph, null, false);
  slideCaret(glyph, 100.2, false);
  expect(state.width).toBe('');
  expect(state.transitionDuration).toBe('');
});

test('scroll jumps and reduced motion place the caret directly', () => {
  const scrolled = createGlyph(300);
  slideCaret(scrolled.glyph, null, false);
  slideCaret(scrolled.glyph, 100, true);
  expect(scrolled.state.transform).toBe('');
  expect(scrolled.state.transitionDuration).toBe('');

  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { matchMedia: () => ({ matches: true }) },
  });
  try {
    const reduced = createGlyph(140);
    slideCaret(reduced.glyph, null, false);
    slideCaret(reduced.glyph, 100, false);
    expect(reduced.state.transform).toBe('');
    expect(reduced.state.transitionDuration).toBe('');
    expect(reduced.reflows()).toBe(0);
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

test('the token caps long travel and falls back when the duration is invalid', () => {
  withMotionTokens('120ms', () => {
    const capped = createGlyph(940);
    slideCaret(capped.glyph, null, false);
    slideCaret(capped.glyph, 100, false);
    expect(capped.state.transitionDuration).toBe('120ms');
  });

  withMotionTokens('', () => {
    const fallback = createGlyph(940);
    slideCaret(fallback.glyph, null, false);
    slideCaret(fallback.glyph, 100, false);
    expect(fallback.state.transitionDuration).toBe('320ms');
  });
});

test('a missing glyph is a no-op', () => {
  expect(slideCaret(null, 100, false)).toBeNull();
  expect(slideCaret(undefined, 100, false)).toBeNull();
});
