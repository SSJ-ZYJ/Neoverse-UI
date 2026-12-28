import { afterEach, describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { attachSelectionPlate } from './layout/selection-plate.js';

const windows: Window[] = [];

afterEach(() => {
  while (windows.length > 0) windows.pop()?.close();
});

function box(left: number, top: number, width: number, height: number): DOMRect {
  return {
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    toJSON: () => ({ left, top, width, height }),
  } as DOMRect;
}

function createTrack() {
  const win = new Window();
  windows.push(win);
  const doc = win.document;
  const track = doc.createElement('div');
  Object.defineProperty(track, 'getBoundingClientRect', {
    configurable: true,
    value: () => box(10, 20, 200, 300),
  });
  Object.defineProperty(track, 'clientLeft', { configurable: true, value: 1 });
  Object.defineProperty(track, 'clientTop', { configurable: true, value: 2 });

  const indicator = doc.createElement('span');
  indicator.setAttribute('data-ready', 'false');
  track.append(indicator);

  const first = doc.createElement('a');
  first.className = 'item active';
  first.setAttribute('aria-current', 'location');
  Object.defineProperty(first, 'getBoundingClientRect', {
    configurable: true,
    value: () => box(20, 40, 180, 32),
  });
  const second = doc.createElement('a');
  second.className = 'item';
  Object.defineProperty(second, 'getBoundingClientRect', {
    configurable: true,
    value: () => box(20, 80, 180, 40),
  });
  const firstGroup = doc.createElement('div');
  firstGroup.setAttribute('data-neoverse-selection-group', 'first');
  firstGroup.append(first);
  const secondGroup = doc.createElement('div');
  secondGroup.setAttribute('data-neoverse-selection-group', 'second');
  secondGroup.append(second);
  track.append(firstGroup, secondGroup);
  doc.body.append(track);

  return {
    win,
    track: track as unknown as HTMLElement,
    indicator: indicator as unknown as HTMLElement,
    first,
    second,
  };
}

function frame(win: Window): Promise<void> {
  return new Promise((resolve) => win.requestAnimationFrame(() => resolve()));
}

describe('attachSelectionPlate', () => {
  test.each([true, false])(
    'reveals a nested row only on selection or layout changes with a moving plate: %s',
    async (moving) => {
      const { win, track, indicator, first, second } = createTrack();
      let height = 70;
      Object.defineProperty(track, 'clientHeight', { get: () => height });
      Object.defineProperty(first, 'getBoundingClientRect', {
        value: () => box(20, 40 - track.scrollTop, 180, 32),
      });
      Object.defineProperty(second, 'getBoundingClientRect', {
        value: () => box(20, 110 - track.scrollTop, 180, 40),
      });
      first.className = 'item';
      second.className = 'item active';
      const detach = attachSelectionPlate(track, moving ? indicator : null, '.active', {
        revealSelected: true,
      });
      expect(track.scrollTop).toBe(58);
      if (moving) {
        expect(indicator.style.getPropertyValue('--neoverse-selection-block-offset')).toBe('88px');
      }
      const update = async () => {
        await Promise.resolve();
        await frame(win);
        await frame(win);
      };
      track.scrollTop = 64;
      first.className = 'item active';
      second.className = 'item';
      await update();
      expect(track.scrollTop).toBe(18);
      track.scrollTop = 64;
      first.className = 'item';
      second.className = 'item active';
      await update();
      expect(track.scrollTop).toBe(64);
      track.scrollTop = 0;
      second.className = 'item active highlighted';
      await update();
      expect(track.scrollTop).toBe(0);
      height = 50;
      second.className = 'item active';
      await update();
      expect(track.scrollTop).toBe(78);
      first.className = 'item active';
      second.className = 'item';
      await update();
      expect(track.scrollTop).toBe(18);
      first.className = 'item';
      await update();
      expect(track.scrollTop).toBe(18);
      detach();
    },
  );

  test('publishes the full rect of a nested selection and follows a class change', async () => {
    const { win, track, indicator, first, second } = createTrack();
    const detach = attachSelectionPlate(track, indicator, '.active');
    await frame(win);
    await frame(win);

    expect(indicator.dataset.ready).toBe('true');
    expect(indicator.style.getPropertyValue('--neoverse-selection-offset')).toBe('9px');
    expect(indicator.style.getPropertyValue('--neoverse-selection-block-offset')).toBe('18px');
    expect(indicator.style.getPropertyValue('--neoverse-selection-width')).toBe('180px');
    expect(indicator.style.getPropertyValue('--neoverse-selection-height')).toBe('32px');

    first.className = 'item';
    first.removeAttribute('aria-current');
    second.className = 'item active';
    second.setAttribute('aria-current', 'location');
    await Promise.resolve();
    await frame(win);
    await frame(win);

    expect(indicator.style.getPropertyValue('--neoverse-selection-block-offset')).toBe('58px');
    expect(indicator.style.getPropertyValue('--neoverse-selection-height')).toBe('40px');

    detach();
  });

  test('follows only local material boundaries as the active row moves or disappears', async () => {
    const { win, track, indicator, first, second } = createTrack();
    const material = 'data-neoverse-material';
    indicator.className = 'ui-navigation-selection';
    track.setAttribute(material, 'frosted');
    first.parentElement?.setAttribute(material, 'solid');
    first.setAttribute(material, 'glass');
    const detach = attachSelectionPlate(track, indicator, '.active');
    expect(indicator.getAttribute(material)).toBe('glass');

    const update = async () => {
      await Promise.resolve();
      await frame(win);
      await frame(win);
    };
    first.setAttribute(material, 'unknown');
    await update();
    expect(indicator.getAttribute(material)).toBe('solid');
    second.parentElement?.append(first);
    await update();
    expect(indicator.hasAttribute(material)).toBe(false);
    second.parentElement?.setAttribute(material, 'glass');
    await update();
    expect(indicator.getAttribute(material)).toBe('glass');
    first.className = 'item';
    await update();
    expect(indicator.hasAttribute(material)).toBe(false);
    second.className = 'item active';
    await update();
    expect(indicator.getAttribute(material)).toBe('glass');
    detach();
    expect(indicator.hasAttribute(material)).toBe(false);
  });

  test('hides the plate when the selection disappears', async () => {
    const { win, track, indicator, first } = createTrack();
    const detach = attachSelectionPlate(track, indicator, '.active');
    await frame(win);
    await frame(win);
    expect(indicator.dataset.ready).toBe('true');

    first.className = 'item';
    first.removeAttribute('aria-current');
    await Promise.resolve();
    await frame(win);
    await frame(win);

    expect(indicator.dataset.ready).toBe('false');
    detach();
  });

  test('resets the plate at the destination across a group boundary', async () => {
    const { win, track, indicator, first, second } = createTrack();
    const instantStates: boolean[] = [];
    Object.defineProperty(indicator, 'offsetWidth', {
      configurable: true,
      get: () => {
        instantStates.push(indicator.hasAttribute('data-instant'));
        return 0;
      },
    });
    const detach = attachSelectionPlate(track, indicator, '.active', {
      groupSelector: '[data-neoverse-selection-group]',
    });
    await frame(win);
    await frame(win);

    first.className = 'item';
    first.removeAttribute('aria-current');
    second.className = 'item active';
    second.setAttribute('aria-current', 'location');
    await Promise.resolve();
    await frame(win);
    await frame(win);

    expect(instantStates).toContain(true);
    expect(indicator.style.getPropertyValue('--neoverse-selection-block-offset')).toBe('58px');
    expect(indicator.style.getPropertyValue('--neoverse-selection-height')).toBe('40px');
    detach();
  });

  test.each(['track', 'layout owner'] as const)('follows reflow from the %s', async (source) => {
    const { win, track, indicator, first } = createTrack();
    const doc = win.document;
    let top = 40;
    Object.defineProperty(first, 'getBoundingClientRect', {
      configurable: true,
      value: () => box(20, top, 180, 32),
    });
    const growing = doc.createElement('div');
    first.parentElement?.append(growing);
    let running = false;
    const stubAnimation = (property: string) =>
      ({
        playState: 'running',
        effect: {
          target: growing,
          getKeyframes: () => [{ [property]: '0px' }, { [property]: '120px' }],
          getComputedTiming: () => ({ endTime: 200 }),
        },
      }) as unknown as Animation;
    const owner = doc.body as unknown as HTMLElement;
    const animation = stubAnimation(source === 'track' ? 'height' : 'inlineSize');
    Object.defineProperty(source === 'track' ? track : owner, 'getAnimations', {
      configurable: true,
      value: () => (running ? [animation] : []),
    });

    const detach = attachSelectionPlate(
      track,
      indicator,
      '.active',
      source === 'track' ? {} : { layoutOwner: owner },
    );
    await frame(win);
    await frame(win);
    expect(indicator.style.getPropertyValue('--neoverse-selection-block-offset')).toBe('18px');
    expect(indicator.hasAttribute('data-instant')).toBe(false);

    // A mutation measures once while the layout above the selection animates.
    running = true;
    growing.className = 'expanding';
    top = 80;
    await Promise.resolve();
    await frame(win);
    await frame(win);
    expect(indicator.style.getPropertyValue('--neoverse-selection-block-offset')).toBe('58px');
    expect(indicator.hasAttribute('data-instant')).toBe(true);

    // Later frames keep tracking without any further mutation.
    top = 120;
    await frame(win);
    expect(indicator.style.getPropertyValue('--neoverse-selection-block-offset')).toBe('98px');

    // The first frame without the animation settles and restores the transition.
    running = false;
    await frame(win);
    expect(indicator.style.getPropertyValue('--neoverse-selection-block-offset')).toBe('98px');
    expect(indicator.hasAttribute('data-instant')).toBe(false);
    detach();
  });

  test('clamps the plate to a collapsing disclosure ancestor', async () => {
    const { win, track, indicator, first } = createTrack();
    const doc = win.document;
    const list = doc.createElement('ul');
    list.style.overflow = 'hidden';
    first.parentElement?.insertBefore(list, first);
    list.append(first);
    let clipHeight = 40;
    Object.defineProperty(list, 'getBoundingClientRect', {
      configurable: true,
      value: () => box(20, 40, 180, clipHeight),
    });
    Object.defineProperty(list, 'offsetWidth', { configurable: true, value: 180 });
    Object.defineProperty(list, 'offsetHeight', { configurable: true, value: 40 });
    Object.defineProperty(list, 'clientWidth', { configurable: true, value: 180 });
    Object.defineProperty(list, 'clientHeight', { configurable: true, value: 40 });

    let running = false;
    const animation = {
      playState: 'running',
      effect: {
        target: list,
        getKeyframes: () => [{ height: '40px' }, { height: '0px' }],
        getComputedTiming: () => ({ endTime: 200 }),
      },
    } as unknown as Animation;
    Object.defineProperty(track, 'getAnimations', {
      configurable: true,
      value: () => (running ? [animation] : []),
    });

    const detach = attachSelectionPlate(track, indicator, '.active');
    await frame(win);
    await frame(win);
    expect(indicator.style.getPropertyValue('--neoverse-selection-height')).toBe('32px');

    // The disclosure has started; only the top 10px of the selected row remains
    // inside the clipped list. The plate must shrink with it.
    running = true;
    clipHeight = 10;
    list.style.overflow = 'clip';
    await Promise.resolve();
    await frame(win);
    await frame(win);
    expect(indicator.style.getPropertyValue('--neoverse-selection-block-offset')).toBe('18px');
    expect(indicator.style.getPropertyValue('--neoverse-selection-height')).toBe('10px');

    clipHeight = 0;
    list.style.overflow = 'hidden';
    await Promise.resolve();
    await frame(win);
    await frame(win);
    expect(indicator.dataset.ready).toBe('false');
    detach();
  });

  test('keeps the spatial transition for paint-only animations', async () => {
    const { win, track, indicator, first } = createTrack();
    const doc = win.document;
    const tinted = doc.createElement('div');
    first.parentElement?.append(tinted);
    Object.defineProperty(track, 'getAnimations', {
      configurable: true,
      value: () => [
        {
          playState: 'running',
          effect: {
            target: tinted,
            getKeyframes: () => [{ backgroundColor: 'red' }, { backgroundColor: 'blue' }],
            getComputedTiming: () => ({ endTime: 200 }),
          },
        } as unknown as Animation,
      ],
    });

    const detach = attachSelectionPlate(track, indicator, '.active');
    await frame(win);
    await frame(win);

    tinted.className = 'tinted';
    await Promise.resolve();
    await frame(win);
    await frame(win);

    expect(indicator.hasAttribute('data-instant')).toBe(false);
    detach();
  });
});
