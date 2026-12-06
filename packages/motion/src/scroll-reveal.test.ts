import { afterEach, describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import {
  attachScrollReveal,
  motionStaticAttribute,
  presenceDataAttribute,
  scrollRevealAttribute,
  scrollRevealDistanceAttribute,
  scrollRevealFadeAttribute,
  scrollRootAttribute,
} from './index.js';

interface MockObserverRecord {
  callback: IntersectionObserverCallback;
  options: IntersectionObserverInit | undefined;
  observed: Set<Element>;
  disconnected: boolean;
}

function createDom(reducedMotion = false) {
  const browser = new Window();
  const records: MockObserverRecord[] = [];
  const listeners = new Set<() => void>();
  let reduced = reducedMotion;

  class MockIntersectionObserver implements IntersectionObserver {
    readonly root: Element | Document | null;
    readonly rootMargin: string;
    readonly thresholds: readonly number[];
    private record: MockObserverRecord;

    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      this.root = options?.root ?? null;
      this.rootMargin = options?.rootMargin ?? '0px';
      this.thresholds = Array.isArray(options?.threshold)
        ? options.threshold
        : [options?.threshold ?? 0];
      this.record = { callback, options, observed: new Set(), disconnected: false };
      records.push(this.record);
    }

    observe(target: Element): void {
      this.record.observed.add(target);
    }

    unobserve(target: Element): void {
      this.record.observed.delete(target);
    }

    disconnect(): void {
      this.record.disconnected = true;
      this.record.observed.clear();
    }

    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }

  const win = browser as unknown as Window & typeof globalThis;
  browser.document.documentElement.style.setProperty('--neoverse-motion-enter-duration', '220ms');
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
  const matchMedia = () => ({
    get matches() {
      return reduced;
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  });
  Object.defineProperty(win, 'matchMedia', { configurable: true, value: matchMedia });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: win });
  Object.defineProperty(globalThis, 'getComputedStyle', {
    configurable: true,
    value: browser.getComputedStyle.bind(browser),
  });

  const trigger = (index: number, isIntersecting: boolean, target: Element) => {
    const rec = records[index];
    if (!rec || rec.disconnected) return;
    rec.callback(
      [{ isIntersecting, target } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
  };

  const setReduced = (next: boolean) => {
    reduced = next;
    for (const listener of listeners) listener();
  };

  return {
    browser,
    document: browser.document as unknown as Document,
    records,
    trigger,
    setReduced,
  };
}

let cleanup: (() => Promise<void>) | undefined;

afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
  Reflect.deleteProperty(globalThis, 'window');
  Reflect.deleteProperty(globalThis, 'getComputedStyle');
});

describe('attachScrollReveal', () => {
  test('starts pending, enters on intersection, settles on transitionend, and disconnects when once=true', () => {
    const { browser, document, records, trigger } = createDom(false);
    cleanup = () => browser.happyDOM.close();

    const el = document.createElement('section');
    document.body.append(el);
    const states: string[] = [];

    const handle = attachScrollReveal(el, {
      variant: 'slide-start',
      fade: false,
      distance: 'far',
      threshold: 0.25,
      delay: 80,
      once: true,
      onStateChange: (state) => states.push(state),
    });

    expect(el.getAttribute(presenceDataAttribute)).toBe('slide-start');
    expect(el.getAttribute(scrollRevealFadeAttribute)).toBe('false');
    expect(el.getAttribute(scrollRevealDistanceAttribute)).toBe('far');
    expect(el.style.getPropertyValue('--neoverse-motion-enter-delay')).toBe('80ms');
    expect(el.getAttribute(scrollRevealAttribute)).toBe('pending');
    expect(records).toHaveLength(1);
    expect(records[0]?.options?.threshold).toBe(0.25);

    trigger(0, true, el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(records[0]?.disconnected).toBe(true);

    el.dispatchEvent(new browser.Event('transitionend') as unknown as Event);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('visible');
    expect(states).toEqual(['pending', 'entering', 'visible']);

    handle.dispose();
    expect(el.hasAttribute(scrollRevealAttribute)).toBe(false);
    expect(el.style.getPropertyValue('--neoverse-motion-enter-delay')).toBe('');
  });

  test('replays when once=false and resolves nearest scroll root container', () => {
    const { browser, document, records, trigger } = createDom(false);
    cleanup = () => browser.happyDOM.close();

    const scroller = document.createElement('div');
    scroller.setAttribute(scrollRootAttribute, '');
    const el = document.createElement('div');
    scroller.append(el);
    document.body.append(scroller);

    const handle = attachScrollReveal(el, { once: false });
    expect(records[0]?.options?.root).toBe(scroller);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('pending');

    trigger(0, true, el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(records[0]?.disconnected).toBe(false);

    trigger(0, false, el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('pending');

    trigger(0, true, el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');

    handle.dispose();
    expect(records[0]?.disconnected).toBe(true);
  });

  test('reveals immediately on descendant focusin so focused interactive elements are never invisible', () => {
    const { browser, document } = createDom(false);
    cleanup = () => browser.happyDOM.close();

    const wrapper = document.createElement('div');
    const button = document.createElement('button');
    wrapper.append(button);
    document.body.append(wrapper);

    const handle = attachScrollReveal(wrapper, { once: true });
    expect(wrapper.getAttribute(scrollRevealAttribute)).toBe('pending');

    button.dispatchEvent(new browser.Event('focusin', { bubbles: true }) as unknown as Event);
    expect(wrapper.getAttribute(scrollRevealAttribute)).toBe('entering');
    handle.dispose();
  });

  test('stays visible under reduced motion, static opt-out, or disabled', () => {
    const { browser, document, records, setReduced } = createDom(true);
    cleanup = () => browser.happyDOM.close();

    const el = document.createElement('div');
    document.body.append(el);
    const handle = attachScrollReveal(el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('visible');
    expect(records).toHaveLength(0);
    handle.dispose();

    setReduced(false);
    const staticEl = document.createElement('div');
    staticEl.setAttribute(motionStaticAttribute, '');
    document.body.append(staticEl);
    const staticHandle = attachScrollReveal(staticEl);
    expect(staticEl.getAttribute(scrollRevealAttribute)).toBe('visible');
    expect(records).toHaveLength(0);
    staticHandle.dispose();
  });

  test('settles directly to visible when motion CSS duration tokens are absent', () => {
    const { browser, document, trigger } = createDom(false);
    cleanup = () => browser.happyDOM.close();
    document.documentElement.style.removeProperty('--neoverse-motion-enter-duration');

    const el = document.createElement('div');
    document.body.append(el);
    const handle = attachScrollReveal(el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('pending');
    trigger(0, true, el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('visible');
    handle.dispose();
  });
});
