import { afterEach, describe, expect, jest, test } from 'bun:test';
import {
  applyMotionStagger,
  motionStaticAttribute,
  presenceDataAttribute,
  scrollRevealAttribute,
} from './index.js';
import { closeMotionDom, pendingFrames, revealDom } from './motion.test-support.js';

afterEach(closeMotionDom);

describe('applyMotionStagger', () => {
  test('assigns capped sequential delays, skips static children, and cleans up on dispose', () => {
    const { document } = revealDom();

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
    expect(items[0]?.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(items[1]?.hasAttribute(scrollRevealAttribute)).toBe(false);
    expect(
      items.map((item) => item.style.getPropertyValue('--neoverse-motion-enter-delay')),
    ).toEqual(['20ms', '', '70ms', '70ms']);

    const added = document.createElement('li');
    list.append(added);
    handle.refresh();
    expect(added.getAttribute(scrollRevealAttribute)).toBe('visible');

    handle.dispose();
    expect(items[0]?.hasAttribute(scrollRevealAttribute)).toBe(false);
    expect(items[0]?.style.getPropertyValue('--neoverse-motion-enter-delay')).toBe('');
  });

  test('defers wave until visible when trigger="visible" and supports replay', () => {
    const { document, intersect, records } = revealDom();

    const grid = document.createElement('div');
    const a = document.createElement('div');
    const b = document.createElement('div');
    grid.append(a, b);
    document.body.append(grid);

    const handle = applyMotionStagger(grid, { trigger: 'visible', step: 30, once: true });
    expect(a.getAttribute(scrollRevealAttribute)).toBe('pending');
    expect(b.getAttribute(scrollRevealAttribute)).toBe('pending');

    intersect(grid, 0.05);
    expect(a.getAttribute(scrollRevealAttribute)).toBe('pending');
    intersect(grid);
    expect(a.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(b.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(records[0]?.disconnected).toBe(true);

    const added = grid.appendChild(document.createElement('div'));
    handle.replay();
    expect(added.getAttribute(scrollRevealAttribute)).toBe('entering');
    handle.dispose();
  });

  test('scrolling past a wave before paint preserves it and focus skips all delays', () => {
    const { win, document, intersect } = revealDom();
    const frames = pendingFrames(win);
    const grid = document.body.appendChild(document.createElement('div'));
    const first = grid.appendChild(document.createElement('div'));
    const last = grid.appendChild(document.createElement('button'));
    const handle = applyMotionStagger(grid, { trigger: 'visible', step: 1000, once: false });

    intersect(grid);
    intersect(grid, 0);
    for (const frame of frames.values()) frame(0);
    expect(first.getAttribute(scrollRevealAttribute)).toBe('pending');
    intersect(grid);
    for (const frame of frames.values()) frame(0);
    expect(last.getAttribute(scrollRevealAttribute)).toBe('entering');
    last.focus();
    expect(last.getAttribute(scrollRevealAttribute)).toBe('visible');
    expect(first.getAttribute(scrollRevealAttribute)).toBe('visible');
    intersect(grid, 0);
    expect(last.getAttribute(scrollRevealAttribute)).toBe('visible');
    handle.dispose();
  });

  test('the first item can still take focus during an inherited entrance delay', () => {
    const { document, intersect } = revealDom();
    const grid = document.body.appendChild(document.createElement('div'));
    grid.style.setProperty('--neoverse-motion-enter-delay', '1s');
    const item = grid.appendChild(document.createElement('button'));
    jest.useFakeTimers();
    try {
      const handle = applyMotionStagger(grid, { trigger: 'visible' });
      intersect(grid);
      jest.advanceTimersByTime(800);
      expect(item.getAttribute(scrollRevealAttribute)).toBe('entering');
      item.focus();
      expect(item.getAttribute(scrollRevealAttribute)).toBe('visible');
      handle.dispose();
    } finally {
      jest.useRealTimers();
    }
  });

  test('settles all items visible immediately when reduced motion is preferred', () => {
    const { document } = revealDom(true);

    const grid = document.createElement('div');
    const a = document.createElement('div');
    grid.append(a);
    document.body.append(grid);

    const handle = applyMotionStagger(grid, { trigger: 'visible' });
    expect(a.getAttribute(scrollRevealAttribute)).toBe('visible');
    handle.dispose();
  });
});
