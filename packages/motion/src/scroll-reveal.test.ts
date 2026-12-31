import { afterEach, describe, expect, jest, test } from 'bun:test';
import {
  attachScrollReveal,
  motionStaticAttribute,
  presenceDataAttribute,
  scrollRevealAttribute,
  scrollRevealDistanceAttribute,
  scrollRevealFadeAttribute,
  scrollRootAttribute,
} from './index.js';
import { closeMotionDom, pendingFrames, revealDom } from './motion.test-support.js';

afterEach(closeMotionDom);

describe('attachScrollReveal', () => {
  test('starts pending, enters on intersection, settles on transitionend, and disconnects when once=true', () => {
    const { document, records, intersect } = revealDom();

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

    intersect(el, 0.1);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('pending');
    intersect(el, 0.25);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(records[0]?.disconnected).toBe(true);

    const transitionEnd = (propertyName: string) =>
      el.dispatchEvent(Object.assign(new Event('transitionend'), { propertyName }));
    transitionEnd('color');
    expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');
    transitionEnd('translate');
    expect(el.getAttribute(scrollRevealAttribute)).toBe('visible');
    expect(states).toEqual(['pending', 'entering', 'visible']);

    intersect(el, 0);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('visible');
    handle.reset();
    expect(el.getAttribute(scrollRevealAttribute)).toBe('pending');
    intersect(el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');

    handle.dispose();
    expect(el.hasAttribute(scrollRevealAttribute)).toBe(false);
    expect(el.style.getPropertyValue('--neoverse-motion-enter-delay')).toBe('');
  });

  test('replays when once=false and resolves nearest scroll root container', () => {
    const { document, records, intersect } = revealDom();

    const scroller = document.createElement('div');
    scroller.setAttribute(scrollRootAttribute, '');
    const el = document.createElement('div');
    scroller.append(el);
    document.body.append(scroller);

    const handle = attachScrollReveal(el, { once: false });
    expect(records[0]?.options?.root).toBe(scroller);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('pending');

    intersect(el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(records[0]?.disconnected).toBe(false);

    intersect(el, 0);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('pending');

    intersect(el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');

    handle.dispose();
    expect(records[0]?.disconnected).toBe(true);
  });

  test.each([true, false])('leaving before paint preserves the next entrance (once=%s)', (once) => {
    const { win, document, intersect } = revealDom();
    const frames = pendingFrames(win);
    const el = document.body.appendChild(document.createElement('section'));
    const handle = attachScrollReveal(el, { once, threshold: 0.7 });

    intersect(el);
    intersect(el, 0);
    for (const frame of frames.values()) frame(0);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('pending');

    intersect(el, Math.fround(0.7));
    for (const frame of frames.values()) frame(0);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');
    intersect(el, 0);
    expect(el.getAttribute(scrollRevealAttribute)).toBe(once ? 'entering' : 'pending');
    handle.dispose();
  });

  test('a tall section enters on actual overlap when its threshold cannot fit in the root', () => {
    const { win, document, intersect } = revealDom();
    const el = document.body.appendChild(document.createElement('section'));
    const handle = attachScrollReveal(el, { threshold: 0.5 });
    const bounds = {
      rootBounds: new win.DOMRect(0, 0, 200, 100),
      boundingClientRect: new win.DOMRect(0, 0, 100, 400),
    };

    intersect(el, 0, { ...bounds, isIntersecting: true });
    expect(el.getAttribute(scrollRevealAttribute)).toBe('pending');
    intersect(el, 0.25, bounds);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');
    handle.dispose();
  });

  test.each(['pending', 'entering'])('focus skips delay while %s and stays visible', (state) => {
    const { document, intersect } = revealDom();

    const wrapper = document.createElement('div');
    const button = document.createElement('button');
    wrapper.append(button);
    document.body.append(wrapper);

    const handle = attachScrollReveal(wrapper, { once: false, delay: 1000 });
    if (state === 'entering') intersect(wrapper);
    button.focus();
    expect(wrapper.getAttribute(scrollRevealAttribute)).toBe('visible');
    intersect(wrapper, 0);
    expect(wrapper.getAttribute(scrollRevealAttribute)).toBe('visible');
    button.blur();
    handle.reset();
    expect(wrapper.getAttribute(scrollRevealAttribute)).toBe('pending');
    handle.dispose();
  });

  test('the fallback waits for the CSS delay and duration even after repeated reveal calls', () => {
    const { document, intersect } = revealDom();
    const el = document.body.appendChild(document.createElement('section'));
    el.style.setProperty('--neoverse-motion-enter-delay', '1s');
    jest.useFakeTimers();
    try {
      const handle = attachScrollReveal(el);
      intersect(el);
      jest.advanceTimersByTime(800);
      expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');
      handle.reveal();
      jest.advanceTimersByTime(600);
      expect(el.getAttribute(scrollRevealAttribute)).toBe('visible');
      handle.dispose();
    } finally {
      jest.useRealTimers();
    }
  });

  test('reset cannot hide content without an observer to reveal it', () => {
    const { win, document, replace } = revealDom();
    replace(win, 'IntersectionObserver', undefined);
    const el = document.body.appendChild(document.createElement('div'));
    const handle = attachScrollReveal(el);
    handle.reset();
    expect(el.getAttribute(scrollRevealAttribute)).toBe('visible');
    handle.dispose();
  });

  test.each(['reduced motion', 'static opt-out'])('stays visible under %s', (mode) => {
    const { document, records } = revealDom(mode === 'reduced motion');
    const el = document.body.appendChild(document.createElement('div'));
    if (mode === 'static opt-out') el.setAttribute(motionStaticAttribute, '');
    const handle = attachScrollReveal(el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('visible');
    expect(records).toHaveLength(0);
    handle.dispose();
  });

  test('settles directly to visible when motion CSS duration tokens are absent', () => {
    const { document, intersect } = revealDom();
    document.documentElement.style.removeProperty('--neoverse-motion-enter-duration');

    const el = document.createElement('div');
    document.body.append(el);
    const handle = attachScrollReveal(el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('pending');
    intersect(el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('visible');
    handle.dispose();
  });
});
