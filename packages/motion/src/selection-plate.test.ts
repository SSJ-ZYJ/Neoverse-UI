import { afterEach, describe, expect, test } from 'bun:test';
import { attachSelectionPlate } from './layout/selection-plate.js';
import { closeMotionDom, motionDom, nextFrame } from './motion.test-support.js';

afterEach(closeMotionDom);

function createTrack(secondTop = 80) {
  const { win, document } = motionDom();
  const track = document.body.appendChild(document.createElement('div'));
  track.getBoundingClientRect = () => new win.DOMRect(10, 20, 200, 300);
  Object.defineProperties(track, { clientLeft: { value: 1 }, clientTop: { value: 2 } });
  const indicator = track.appendChild(document.createElement('span'));
  indicator.dataset.ready = 'false';
  const value = (name: string) => indicator.style.getPropertyValue(`--neoverse-selection-${name}`);

  function row(name: string, top: number, height: number) {
    const group = track.appendChild(document.createElement('div'));
    group.setAttribute('data-neoverse-selection-group', name);
    const link = group.appendChild(document.createElement('a'));
    link.className = 'item';
    link.getBoundingClientRect = () => new win.DOMRect(20, top - track.scrollTop, 180, height);
    return link;
  }
  const first = row('first', 40, 32);
  const second = row('second', secondTop, 40);
  first.className = 'item active';
  first.setAttribute('aria-current', 'location');
  function selectSecond() {
    first.className = 'item';
    first.removeAttribute('aria-current');
    second.className = 'item active';
    second.setAttribute('aria-current', 'location');
  }
  async function update() {
    await Promise.resolve();
    await nextFrame(win);
    await nextFrame(win);
  }
  return { win, track, indicator, first, second, selectSecond, update, value };
}

function activeEffect(owner: HTMLElement, target: HTMLElement, property: string) {
  const values = property === 'backgroundColor' ? ['red', 'blue'] : ['0px', '120px'];
  const animation = {
    playState: 'idle',
    effect: {
      target,
      getKeyframes: () => values.map((value) => ({ [property]: value })),
      getComputedTiming: () => ({ endTime: 200 }),
    },
  };
  Object.defineProperty(owner, 'getAnimations', {
    value: () => (animation.playState === 'running' ? [animation] : []),
  });
  return animation;
}

describe('attachSelectionPlate', () => {
  test.each([true, false])(
    'reveals a nested row only on selection or layout changes with a moving plate: %s',
    async (moving) => {
      const { track, indicator, first, second, update, value } = createTrack(110);
      let height = 70;
      Object.defineProperty(track, 'clientHeight', { get: () => height });
      first.className = 'item';
      second.className = 'item active';
      const detach = attachSelectionPlate(track, moving ? indicator : null, '.active', {
        revealSelected: true,
      });
      expect(track.scrollTop).toBe(58);
      if (moving) expect(value('block-offset')).toBe('88px');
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

  test('publishes the nested selection rect and hides it when selection disappears', async () => {
    const { track, indicator, second, selectSecond, update, value } = createTrack();
    const detach = attachSelectionPlate(track, indicator, '.active');
    await update();
    expect(indicator.dataset.ready).toBe('true');
    expect(value('offset')).toBe('9px');
    expect(value('block-offset')).toBe('18px');
    expect(value('width')).toBe('180px');
    expect(value('height')).toBe('32px');
    selectSecond();
    await update();
    expect(value('block-offset')).toBe('58px');
    expect(value('height')).toBe('40px');
    second.className = 'item';
    second.removeAttribute('aria-current');
    await update();
    expect(indicator.dataset.ready).toBe('false');
    detach();
  });

  test('follows only local material boundaries as the active row moves or disappears', async () => {
    const { track, indicator, first, second, update } = createTrack();
    const material = 'data-neoverse-material';
    indicator.className = 'ui-navigation-selection';
    track.setAttribute(material, 'frosted');
    first.parentElement?.setAttribute(material, 'solid');
    first.setAttribute(material, 'glass');
    const detach = attachSelectionPlate(track, indicator, '.active');
    expect(indicator.getAttribute(material)).toBe('glass');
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

  test('resets the plate at the destination across a group boundary', async () => {
    const { track, indicator, selectSecond, update, value } = createTrack();
    const instantStates: boolean[] = [];
    Object.defineProperty(indicator, 'offsetWidth', {
      get: () => {
        instantStates.push(indicator.hasAttribute('data-instant'));
        return 0;
      },
    });
    const detach = attachSelectionPlate(track, indicator, '.active', {
      groupSelector: '[data-neoverse-selection-group]',
    });
    await update();
    instantStates.length = 0;
    selectSecond();
    await update();
    expect(instantStates).toContain(true);
    expect(value('block-offset')).toBe('58px');
    expect(value('height')).toBe('40px');
    detach();
  });

  test.each(['track', 'layout owner'])('follows reflow from the %s', async (source) => {
    const { win, track, indicator, first, update, value } = createTrack();
    let top = 40;
    first.getBoundingClientRect = () => new win.DOMRect(20, top, 180, 32);
    const growing = document.createElement('div');
    first.parentElement?.append(growing);
    const local = source === 'track';
    const animation = activeEffect(
      local ? track : document.body,
      growing,
      local ? 'height' : 'inlineSize',
    );
    const detach = attachSelectionPlate(
      track,
      indicator,
      '.active',
      local ? {} : { layoutOwner: document.body },
    );
    await update();
    expect(value('block-offset')).toBe('18px');
    expect(indicator.hasAttribute('data-instant')).toBe(false);

    animation.playState = 'running';
    growing.className = 'expanding';
    top = 80;
    await update();
    expect(value('block-offset')).toBe('58px');
    expect(indicator.hasAttribute('data-instant')).toBe(true);
    // Later frames keep tracking without another mutation.
    top = 120;
    await nextFrame(win);
    expect(value('block-offset')).toBe('98px');
    animation.playState = 'finished';
    await nextFrame(win);
    expect(value('block-offset')).toBe('98px');
    expect(indicator.hasAttribute('data-instant')).toBe(false);
    detach();
  });

  test('clamps the plate to a collapsing disclosure ancestor', async () => {
    const { win, track, indicator, first, update, value } = createTrack();
    const list = document.createElement('ul');
    list.style.overflow = 'hidden';
    first.parentElement?.insertBefore(list, first);
    list.append(first);
    const clip = new win.DOMRect(20, 40, 180, 40);
    list.getBoundingClientRect = () => clip;
    Object.defineProperties(list, {
      offsetWidth: { value: 180 },
      offsetHeight: { value: 40 },
      clientWidth: { value: 180 },
      clientHeight: { value: 40 },
    });
    const animation = activeEffect(track, list, 'height');
    const detach = attachSelectionPlate(track, indicator, '.active');
    await update();
    expect(value('height')).toBe('32px');
    animation.playState = 'running';
    clip.height = 10;
    list.style.overflow = 'clip';
    await update();
    expect(value('block-offset')).toBe('18px');
    expect(value('height')).toBe('10px');
    clip.height = 0;
    list.style.overflow = 'hidden';
    await update();
    expect(indicator.dataset.ready).toBe('false');
    detach();
  });

  test('keeps the spatial transition for paint-only animations', async () => {
    const { track, indicator, first, update } = createTrack();
    const tinted = document.createElement('div');
    first.parentElement?.append(tinted);
    activeEffect(track, tinted, 'backgroundColor').playState = 'running';
    const detach = attachSelectionPlate(track, indicator, '.active');
    await update();
    tinted.className = 'tinted';
    await update();
    expect(indicator.hasAttribute('data-instant')).toBe(false);
    detach();
  });
});
