import { afterEach, describe, expect, test } from 'bun:test';
import { animateDisclosure, attachLayoutSizeMotion } from './index.js';
import { closeMotionDom, motionBox, motionDom } from './motion.test-support.js';

afterEach(closeMotionDom);

const marker = 'data-neoverse-size-motion';
const labelMarker = 'data-neoverse-size-motion-label';
const exclude = '[data-size-motion-ignore]';

function target(parent: HTMLElement, width: number, height: number) {
  const item = motionBox(parent, width, height);
  item.setAttribute(marker, '');
  return item;
}

function setupTree(reduced = false) {
  const { win, document, media, replace } = motionDom(reduced);
  const root = motionBox(document.body, 800, 600);
  const card = target(root, 320, 200);
  const button = target(card, 100, 32);
  const label = motionBox(button, 80, 20);
  label.setAttribute(labelMarker, '');
  const events: string[] = [];
  root.addEventListener('neoverse-motion-start', (event) => events.push(event.type));

  // Deliver resize and mutation batches independently, including before the first resize.
  const observed = new Set<Element>();
  let resize: (entries: { target: Element; borderBoxSize: ResizeObserverSize[] }[]) => void;
  class ResizeObserver {
    constructor(callback: typeof resize) {
      resize = callback;
    }
    observe(element: Element) {
      observed.add(element);
    }
    unobserve(element: Element) {
      observed.delete(element);
    }
    disconnect() {
      observed.clear();
    }
  }
  const measure = (...elements: HTMLElement[]) =>
    resize(
      elements.map((target) => ({
        target,
        borderBoxSize: [{ inlineSize: target.offsetWidth, blockSize: target.offsetHeight }],
      })),
    );

  type Change = { type: string; target: Element; addedNodes: Element[]; removedNodes: Element[] };
  const observers = new Set<MutationObserver>();
  class MutationObserver {
    attributes = false;
    constructor(readonly callback: (records: Change[]) => void) {}
    observe(_element: Element, options: MutationObserverInit) {
      this.attributes = !!options.attributes;
      observers.add(this);
    }
    disconnect() {
      observers.delete(this);
    }
  }
  function mutate(target: Element, addedNodes: Element[] = [], removedNodes: Element[] = []) {
    const type = addedNodes.length || removedNodes.length ? 'childList' : 'attributes';
    for (const observer of observers) {
      if (observer.attributes === (type === 'attributes')) {
        observer.callback([{ type, target, addedNodes, removedNodes }]);
      }
    }
  }

  replace(win, 'ResizeObserver', ResizeObserver);
  replace(win, 'MutationObserver', MutationObserver);
  Object.defineProperty(win, 'getComputedStyle', {
    value(element: typeof card) {
      // Until cancellation, the fill masks the natural size on the animated axes.
      const animation = element.animations.at(-1);
      const frame = animation?.canceled === 0 ? animation.keyframes[0] : undefined;
      const width = frame?.width ?? `${element.offsetWidth}px`;
      return {
        width,
        inlineSize: width,
        height: frame?.height ?? `${element.offsetHeight}px`,
        getPropertyValue: (name: string) =>
          name === '--neoverse-motion-spatial-duration' ? '420ms' : 'linear',
      };
    },
  });
  return { root, card, button, label, media, observed, events, measure, mutate };
}

describe('attachLayoutSizeMotion', () => {
  test('animates height only, without locking a nested button label, and releases on finish', async () => {
    const { root, card, button, label, events, observed, measure, mutate } = setupTree();
    const detach = attachLayoutSizeMotion(root);
    measure(card, button);
    card.rect.height = 260;
    mutate(card);
    expect(card.animations).toHaveLength(1);
    const animation = card.animations[0];
    expect(animation?.keyframes).toEqual([
      { height: '200px', minHeight: '200px', maxHeight: '200px' },
      { height: '260px', minHeight: '260px', maxHeight: '260px' },
    ]);
    expect(button.animations).toHaveLength(0);
    expect(label.animations).toHaveLength(0);
    expect(events).toEqual(['neoverse-motion-start']);
    expect(observed.has(card)).toBe(false);
    animation?.finish();
    await Promise.resolve();
    expect(animation?.canceled).toBe(1);
    expect(observed.has(card)).toBe(true);

    // When both resize, only the button owns the label lock.
    measure(card, button);
    card.rect.height = 320;
    button.rect.width = 140;
    mutate(button);
    expect(card.animations).toHaveLength(2);
    expect(button.animations).toHaveLength(1);
    expect(label.animations).toHaveLength(1);
    detach();
  });

  test('late cards resize on the first language change without restarting retained cards', () => {
    const { root, card, media, observed, events, mutate } = setupTree();
    const detach = attachLayoutSizeMotion(root, {
      rootAttributesOnly: true,
      attributes: ['lang'],
      exclude: '.static',
    });
    const section = motionBox(root, 320, 320);
    const late = target(section, 210, 150);
    const excluded = target(section, 100, 80);
    excluded.className = 'static';
    mutate(root, [section]);
    expect(events).toEqual([]);
    expect(observed.has(excluded)).toBe(false);

    late.rect.width = 300;
    late.rect.height = 180;
    card.rect.width = 350;
    mutate(root);
    expect(late.animations[0]?.keyframes.map(({ width, height }) => [width, height])).toEqual([
      ['210px', '150px'],
      ['300px', '180px'],
    ]);
    section.remove();
    const next = target(root, 210, 150);
    mutate(root, [next], [section]);
    expect(late.animations[0]?.canceled).toBe(1);
    expect(observed.has(next)).toBe(true);
    expect(card.animations[0]?.canceled).toBe(0);
    expect(events).toEqual(['neoverse-motion-start']);

    media.matches = true;
    next.rect.width = 280;
    mutate(root);
    expect(next.animations).toEqual([]);
    detach();
    expect(card.animations[0]?.canceled).toBe(1);
    expect(observed.size).toBe(0);
    mutate(root, [next]);
    expect(observed.size).toBe(0);
  });

  test('a wrapping viewport follows each new endpoint and releases on interruption', async () => {
    const { root, button, label, observed, measure, mutate } = setupTree();
    label.setAttribute(labelMarker, 'flow');
    const detach = attachLayoutSizeMotion(root);
    measure(button);
    button.rect.height = 64;
    mutate(button);
    expect(label.animations).toHaveLength(0);

    button.rect.width = 240;
    label.rect.width = 220;
    mutate(button);
    expect(label.animations[0]?.keyframes[0]?.gridTemplateColumns).toBe('220px');
    expect(label.animations[0]?.keyframes[0]?.whiteSpace).toBeUndefined();

    button.rect.width = 150;
    label.rect.width = 130;
    mutate(button);
    expect(label.animations[0]?.canceled).toBe(1);
    expect(label.animations[1]?.keyframes[0]?.gridTemplateColumns).toBe('130px');
    button.animations.at(-1)?.cancel();
    await Promise.resolve();
    expect(label.animations[1]?.canceled).toBe(1);
    expect(observed.has(button)).toBe(true);
    detach();
  });

  test('grouped sidebar links follow their rail while a nested card can still resize', () => {
    const { root, card, button, label, measure, mutate } = setupTree();
    root.className = 'ui-sidebar__nav';
    button.className = 'ui-navigation-item';
    const detach = attachLayoutSizeMotion(root, { exclude });
    measure(card, button);
    card.rect.height = 240;
    button.rect.width = 32;
    mutate(root);
    expect(card.animations).toHaveLength(1);
    expect(button.animations).toHaveLength(0);
    expect(label.animations).toHaveLength(0);
    detach();
  });

  test('switching a link to wrapping releases its width and label until it is compact again', () => {
    const { root, card, button, label, measure, mutate } = setupTree();
    button.className = 'ui-navigation-item';
    const detach = attachLayoutSizeMotion(root);
    measure(card, button);
    button.rect.width = 140;
    mutate(button);
    button.classList.add('ui-navigation-item--wrap');
    card.rect.height = 240;
    mutate(button);
    expect(button.animations[0]?.canceled).toBe(1);
    expect(label.animations[0]?.canceled).toBe(1);
    expect(label.animations).toHaveLength(1);
    expect(card.animations).toHaveLength(1);

    button.classList.remove('ui-navigation-item--wrap');
    mutate(button);
    measure(button);
    button.rect.width = 180;
    mutate(button);
    expect(button.animations[1]?.keyframes.map(({ width }) => width)).toEqual(['140px', '180px']);
    expect(label.animations).toHaveLength(2);
    detach();
  });

  test('an ignored subtree neither resizes its parent nor locks labels on an outer resize', () => {
    const { root, card, button, label, measure, mutate } = setupTree();
    button.setAttribute('data-size-motion-ignore', '');
    const detach = attachLayoutSizeMotion(root, { exclude });
    measure(card, button);
    card.rect.height = 260;
    button.rect.width = 140;
    mutate(label);
    expect(card.animations).toHaveLength(0);
    mutate(root);
    expect(card.animations).toHaveLength(1);
    expect(button.animations).toHaveLength(0);
    expect(label.animations).toHaveLength(0);
    detach();
  });

  test('an opt-out during a resize releases the whole subtree and its labels', () => {
    const { root, card, button, label, measure, mutate } = setupTree();
    const detach = attachLayoutSizeMotion(root, { exclude: '[data-compact]' });
    measure(card, button);
    button.rect.width = 140;
    mutate(button);
    card.setAttribute('data-compact', '');
    mutate(card);
    expect(button.animations[0]?.canceled).toBe(1);
    expect(label.animations[0]?.canceled).toBe(1);
    detach();
  });

  test('root changes before the first resize animate controls but leave excluded labels alone', () => {
    const { root, card, button, label, mutate } = setupTree();
    label.setAttribute('data-size-motion-ignore', '');
    const detach = attachLayoutSizeMotion(root, { rootAttributesOnly: true, exclude });
    card.rect.height = 160;
    button.rect.width = 140;
    mutate(root);
    expect(card.animations[0]?.keyframes.map(({ height }) => height)).toEqual(['200px', '160px']);
    expect(button.animations).toHaveLength(1);
    expect(label.animations).toHaveLength(0);
    detach();
  });

  test('skips size animations under prefers-reduced-motion', () => {
    const { root, card, events, measure, mutate } = setupTree(true);
    const detach = attachLayoutSizeMotion(root);
    measure(card);
    card.rect.height = 260;
    mutate(card);
    expect(card.animations).toHaveLength(0);
    expect(events).toEqual([]);
    detach();
  });

  test('ignores disclosure-owned changes on a card while keeping sibling buttons live', async () => {
    const { root, card, button, measure, mutate } = setupTree();
    const region = motionBox(card, 300, 120);
    const detach = attachLayoutSizeMotion(root);
    measure(card, button);
    const disclosure = animateDisclosure(region, false, { duration: '240ms', easing: 'ease-out' });
    expect(region.animations).toHaveLength(1);
    button.rect.width = 128;
    card.rect.height = 140;
    mutate(button);
    expect(button.animations).toHaveLength(1);
    expect(card.animations).toHaveLength(0);

    // The region becomes hidden before the card's resize notification arrives.
    region.animations[0]?.finish();
    await Promise.resolve();
    mutate(region);
    await disclosure.finished;
    expect(card.animations).toHaveLength(0);
    await Promise.resolve();
    measure(card);
    card.rect.height = 260;
    mutate(card);
    expect(card.animations).toHaveLength(1);
    detach();
  });
});
