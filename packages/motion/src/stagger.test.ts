import { afterEach, describe, expect, test } from 'bun:test';
import {
  applyMotionStagger,
  motionStaticAttribute,
  presenceDataAttribute,
  scrollRevealAttribute,
} from './index.js';
import { closeMotionDom, revealDom } from './motion.test-support.js';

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

    intersect(grid);
    expect(a.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(b.getAttribute(scrollRevealAttribute)).toBe('entering');
    expect(records[0]?.disconnected).toBe(true);

    const added = grid.appendChild(document.createElement('div'));
    handle.replay();
    expect(added.getAttribute(scrollRevealAttribute)).toBe('entering');
    handle.dispose();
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
