import { afterEach, describe, expect, test } from 'bun:test';
import {
  attachScrollReveal,
  motionStaticAttribute,
  presenceDataAttribute,
  scrollRevealAttribute,
  scrollRevealDistanceAttribute,
  scrollRevealFadeAttribute,
  scrollRootAttribute,
} from './index.js';
import { closeMotionDom, revealDom } from './motion.test-support.js';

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
    expect(records[0]?.options?.threshold).toBe(0.25);

    intersect(el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(records[0]?.disconnected).toBe(true);

    el.dispatchEvent(new Event('transitionend'));
    expect(el.getAttribute(scrollRevealAttribute)).toBe('visible');
    expect(states).toEqual(['pending', 'entering', 'visible']);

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

    intersect(el, false);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('pending');

    intersect(el);
    expect(el.getAttribute(scrollRevealAttribute)).toBe('entering');

    handle.dispose();
    expect(records[0]?.disconnected).toBe(true);
  });

  test('reveals immediately on descendant focusin so focused interactive elements are never invisible', () => {
    const { document } = revealDom();

    const wrapper = document.createElement('div');
    const button = document.createElement('button');
    wrapper.append(button);
    document.body.append(wrapper);

    const handle = attachScrollReveal(wrapper, { once: true });
    expect(wrapper.getAttribute(scrollRevealAttribute)).toBe('pending');

    button.dispatchEvent(new Event('focusin', { bubbles: true }));
    expect(wrapper.getAttribute(scrollRevealAttribute)).toBe('entering');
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
