import { afterEach, describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import {
  applyMotionStagger,
  motionStaticAttribute,
  presenceDataAttribute,
  scrollRevealAttribute,
} from './index.js';

function createDom(reducedMotion = false) {
  const browser = new Window();
  let observerCb: IntersectionObserverCallback | undefined;
  let disconnected = false;

  class MockIntersectionObserver implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = '0px';
    readonly thresholds = [0.15];
    constructor(cb: IntersectionObserverCallback) {
      observerCb = cb;
    }
    observe(): void {
      // Observed via mock callback trigger in tests.
    }
    unobserve(): void {
      // Unobserve is a no-op in this mock observer.
    }
    disconnect(): void {
      disconnected = true;
    }
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }

  const win = browser as unknown as Window & typeof globalThis;
  Object.defineProperty(win, 'IntersectionObserver', {
    configurable: true,
    value: MockIntersectionObserver,
  });
  Object.defineProperty(win, 'requestAnimationFrame', {
    configurable: true,
    value: (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    },
  });
  Object.defineProperty(win, 'cancelAnimationFrame', {
    configurable: true,
    value: () => undefined,
  });
  Object.defineProperty(win, 'matchMedia', {
    configurable: true,
    value: () => ({
      matches: reducedMotion,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: win });

  return {
    browser,
    document: browser.document as unknown as Document,
    intersect(target: Element, isIntersecting: boolean) {
      observerCb?.(
        [{ isIntersecting, target } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    },
    isDisconnected: () => disconnected,
  };
}

let cleanup: (() => Promise<void>) | undefined;

afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
  Reflect.deleteProperty(globalThis, 'window');
});

describe('applyMotionStagger', () => {
  test('assigns capped sequential delays, skips static children, and cleans up on dispose', () => {
    const { browser, document } = createDom(false);
    cleanup = () => browser.happyDOM.close();

    const list = document.createElement('ul');
    for (let i = 0; i < 4; i += 1) {
      const li = document.createElement('li');
      if (i === 1) li.setAttribute(motionStaticAttribute, '');
      list.append(li);
    }
    document.body.append(list);

    const handle = applyMotionStagger(list, {
      variant: 'pop',
      step: 50,
      max: 1,
      delay: 20,
      trigger: 'mount',
    });

    const items = Array.from(list.children) as HTMLElement[];
    expect(items[0]?.getAttribute(presenceDataAttribute)).toBe('pop');
    expect(items[0]?.style.getPropertyValue('--neoverse-motion-enter-delay')).toBe('20ms');
    expect(items[0]?.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(items[1]?.hasAttribute(scrollRevealAttribute)).toBe(false);
    expect(items[2]?.style.getPropertyValue('--neoverse-motion-enter-delay')).toBe('70ms');
    // Capped at max=1 -> 20 + 1*50 = 70ms
    expect(items[3]?.style.getPropertyValue('--neoverse-motion-enter-delay')).toBe('70ms');

    const added = document.createElement('li');
    list.append(added);
    handle.refresh();
    expect(added.getAttribute(scrollRevealAttribute)).toBe('visible');

    handle.dispose();
    expect(items[0]?.hasAttribute(scrollRevealAttribute)).toBe(false);
    expect(items[0]?.style.getPropertyValue('--neoverse-motion-enter-delay')).toBe('');
  });

  test('defers wave until visible when trigger="visible" and supports replay', () => {
    const { browser, document, intersect, isDisconnected } = createDom(false);
    cleanup = () => browser.happyDOM.close();

    const grid = document.createElement('div');
    const a = document.createElement('div');
    const b = document.createElement('div');
    grid.append(a, b);
    document.body.append(grid);

    const handle = applyMotionStagger(grid, { trigger: 'visible', step: 30, once: true });
    expect(a.getAttribute(scrollRevealAttribute)).toBe('pending');
    expect(b.getAttribute(scrollRevealAttribute)).toBe('pending');

    intersect(grid, true);
    expect(a.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(b.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(isDisconnected()).toBe(true);

    handle.replay();
    expect(a.getAttribute(scrollRevealAttribute)).toBe('entering');
    handle.dispose();
  });

  test('settles all items visible immediately when reduced motion is preferred', () => {
    const { browser, document } = createDom(true);
    cleanup = () => browser.happyDOM.close();

    const grid = document.createElement('div');
    const a = document.createElement('div');
    grid.append(a);
    document.body.append(grid);

    const handle = applyMotionStagger(grid, { trigger: 'visible' });
    expect(a.getAttribute(scrollRevealAttribute)).toBe('visible');
    handle.dispose();
  });
});
