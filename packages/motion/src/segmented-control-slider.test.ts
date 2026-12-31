import { afterEach, describe, expect, test } from 'bun:test';
import { attachSegmentedControlSlider } from './layout/segmented-control-slider.js';
import { closeMotionDom, motionDom, nextFrame } from './motion.test-support.js';

const appearance = 'data-neoverse-appearance-motion';
const snapshot = 'data-neoverse-theme-view-transitioning';
afterEach(closeMotionDom);

function createTrack(firstWidth = 32, secondWidth = 32) {
  const { win, document, replace } = motionDom();
  replace(globalThis, 'MutationObserver', win.MutationObserver);
  const track = document.body.appendChild(document.createElement('span'));
  track.className = 'ui-segmented-control__options';
  const sliderTrack = track.appendChild(document.createElement('span'));
  sliderTrack.className = 'ui-segmented-control__slider-track';
  const slider = sliderTrack.appendChild(document.createElement('span'));
  slider.className = 'ui-segmented-control__slider';
  Object.defineProperty(slider, 'offsetHeight', { value: 32 });

  function option(width: number, left: number) {
    const button = track.appendChild(document.createElement('button'));
    button.type = 'button';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', String(left === 0));
    Object.defineProperties(button, { offsetWidth: { value: width }, offsetLeft: { value: left } });
    return button;
  }
  const first = option(firstWidth, 0);
  const second = option(secondWidth, firstWidth + 3);
  function selectSecond() {
    first.setAttribute('aria-checked', 'false');
    second.setAttribute('aria-checked', 'true');
  }
  function pointer(target: EventTarget, type: string, clientX = 0) {
    target.dispatchEvent(
      new win.PointerEvent(type, {
        isPrimary: true,
        button: 0,
        pointerId: 1,
        bubbles: true,
        clientX,
        clientY: 16,
      }),
    );
  }
  const offset = () => slider.style.getPropertyValue('--segment-active-offset');
  const root = document.documentElement;
  return { win, root, track, slider, first, second, selectSecond, pointer, offset };
}

describe('attachSegmentedControlSlider', () => {
  test('marks circular options on initial measurement and cleans up on detach', async () => {
    const { win, track, slider, first, pointer } = createTrack();
    const detach = attachSegmentedControlSlider(track);
    expect(slider.dataset.circular).toBe('true');
    pointer(first, 'pointerdown');
    await nextFrame(win);
    expect(slider.hasAttribute('data-pressed')).toBe(true);
    expect(slider.dataset.circular).toBe('true');
    detach();
    expect(slider.hasAttribute('data-circular')).toBe(false);
    expect(slider.hasAttribute('data-pressed')).toBe(false);
  });

  test('marks elongated capsule options as non-circular', () => {
    const { track, slider } = createTrack(88, 72);
    const detach = attachSegmentedControlSlider(track);
    expect(slider.dataset.circular).toBe('false');
    detach();
  });

  test('settles a quick drag without a click on the starting option', async () => {
    const { win, track, slider, first, second, pointer, selectSecond, offset } = createTrack();
    Object.defineProperty(track, 'offsetWidth', { value: 67 });
    track.setPointerCapture = () => undefined;
    track.hasPointerCapture = () => false;
    track.getBoundingClientRect = () => new win.DOMRect(0, 0, 67, 32);
    const clicks: string[] = [];
    first.addEventListener('click', () => clicks.push('first'));
    second.addEventListener('click', () => {
      clicks.push('second');
      selectSecond();
    });
    const detach = attachSegmentedControlSlider(track);
    pointer(first, 'pointerdown', 10);
    pointer(win, 'pointermove', 60);
    pointer(win, 'pointerup', 60);
    expect(clicks).toEqual(['second']);
    const click = new win.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 });
    first.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(clicks).toEqual(['second']);
    await nextFrame(win);
    expect(offset()).toBe('35px');
    expect(slider.hasAttribute('data-dragging')).toBe(false);
    detach();
  });

  test.each(['theme-reveal', 'material-fade'])(
    '%s keeps the pressed destination through capture and delayed radio commit',
    async (kind) => {
      const { win, root, track, slider, second, selectSecond, pointer, offset } = createTrack();
      const detach = attachSegmentedControlSlider(track);
      pointer(second, 'pointerdown');
      await nextFrame(win);
      expect(offset()).toBe('35px');
      pointer(win, 'pointerup');
      root.setAttribute(appearance, kind);
      root.setAttribute(snapshot, '');
      await nextFrame(win);
      expect(offset()).toBe('35px');
      root.removeAttribute(snapshot);
      await Promise.resolve();
      expect(offset()).toBe('35px');
      selectSecond();
      await nextFrame(win);
      expect(offset()).toBe('35px');
      expect(slider.hasAttribute('data-pressed')).toBe(false);
      detach();
    },
  );

  test('a language thumb follows the committed radio through capture and reversal', async () => {
    const { win, root, track, slider, first, second, pointer, selectSecond, offset } =
      createTrack();
    root.ownerDocument.body.dataset.variant = 'language';
    const detach = attachSegmentedControlSlider(track);
    pointer(second, 'pointerdown');
    await nextFrame(win);
    expect(offset()).toBe('0px');
    pointer(win, 'pointerup');
    root.setAttribute(appearance, 'locale');
    root.setAttribute(snapshot, '');
    selectSecond();
    await nextFrame(win);
    expect(offset()).toBe('35px');
    expect(slider.hasAttribute('data-instant')).toBe(false);
    first.setAttribute('aria-checked', 'true');
    second.setAttribute('aria-checked', 'false');
    await nextFrame(win);
    await nextFrame(win);
    expect(offset()).toBe('0px');
    expect(slider.hasAttribute('data-instant')).toBe(false);
    detach();
  });

  test.each(['theme-reveal', 'locale'])(
    'respects %s snapshot timing for radio commits',
    async (kind) => {
      const { win, root, track, slider, selectSecond, offset } = createTrack();
      const detach = attachSegmentedControlSlider(track);
      expect(slider.hasAttribute('data-instant')).toBe(false);
      expect(offset()).toBe('0px');
      const locale = kind === 'locale';
      root.setAttribute(appearance, kind);
      if (locale) root.setAttribute(snapshot, '');
      selectSecond();
      await nextFrame(win);
      await nextFrame(win);
      expect(slider.hasAttribute('data-instant')).toBe(!locale);
      expect(offset()).toBe(locale ? '0px' : '35px');
      root.removeAttribute(locale ? snapshot : appearance);
      await nextFrame(win);
      await nextFrame(win);
      expect(slider.hasAttribute('data-instant')).toBe(false);
      expect(offset()).toBe('35px');
      detach();
    },
  );

  test('theme reveal finishes in-flight geometry without cutting off tint', async () => {
    const { root, track, slider, selectSecond, offset } = createTrack();
    const finished: string[] = [];
    const running = ['translate', 'width', 'scale', 'background-color'].map(
      (transitionProperty) => ({
        transitionProperty,
        finish: () => finished.push(transitionProperty),
      }),
    );
    Object.defineProperty(slider, 'getAnimations', {
      value: () => running.filter((item) => !finished.includes(item.transitionProperty)),
    });
    const detach = attachSegmentedControlSlider(track);
    selectSecond();
    root.setAttribute(appearance, 'theme-reveal');
    await Promise.resolve();
    expect(slider.hasAttribute('data-instant')).toBe(true);
    expect(offset()).toBe('35px');
    expect(finished).toEqual(['translate', 'width', 'scale']);
    detach();
  });
});
