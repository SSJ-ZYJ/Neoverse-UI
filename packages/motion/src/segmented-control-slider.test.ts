import { afterEach, describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { attachSegmentedControlSlider } from './layout/segmented-control-slider.js';

const originalMutationObserver = globalThis.MutationObserver;
const windows: Window[] = [];

afterEach(() => {
  globalThis.MutationObserver = originalMutationObserver;
  while (windows.length > 0) {
    windows.pop()?.close();
  }
});

function createTrack(optionSizes: Array<{ width: number; left: number; height: number }>) {
  const win = new Window();
  windows.push(win);
  globalThis.MutationObserver = win.MutationObserver as unknown as typeof MutationObserver;
  (win as unknown as { matchMedia: () => unknown }).matchMedia = () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  const doc = win.document;
  const track = doc.createElement('span');
  track.className = 'ui-segmented-control__options';

  const sliderTrack = doc.createElement('span');
  sliderTrack.className = 'ui-segmented-control__slider-track';
  const slider = doc.createElement('span');
  slider.className = 'ui-segmented-control__slider';
  Object.defineProperty(slider, 'offsetHeight', {
    configurable: true,
    get: () => optionSizes[0]?.height ?? 32,
  });
  sliderTrack.append(slider);
  track.append(sliderTrack);

  const buttons = optionSizes.map((size, index) => {
    const button = doc.createElement('button');
    button.type = 'button';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', index === 0 ? 'true' : 'false');
    Object.defineProperty(button, 'offsetWidth', { configurable: true, get: () => size.width });
    Object.defineProperty(button, 'offsetLeft', { configurable: true, get: () => size.left });
    track.append(button);
    return button;
  });

  doc.body.append(track);
  return {
    win,
    track: track as unknown as HTMLElement,
    slider: slider as unknown as HTMLElement,
    buttons,
  };
}

describe('attachSegmentedControlSlider', () => {
  test('marks circular options on initial measurement and cleans up on detach', async () => {
    const { win, track, slider, buttons } = createTrack([
      { width: 32, left: 0, height: 32 },
      { width: 32, left: 35, height: 32 },
    ]);

    const detach = attachSegmentedControlSlider(track);
    expect(slider.dataset.circular).toBe('true');

    buttons[0]?.dispatchEvent(
      new win.PointerEvent('pointerdown', {
        isPrimary: true,
        button: 0,
        pointerId: 1,
        bubbles: true,
      }) as unknown as Parameters<NonNullable<(typeof buttons)[0]>['dispatchEvent']>[0],
    );
    await new Promise<void>((resolve) => {
      win.requestAnimationFrame(() => resolve());
    });
    expect(slider.hasAttribute('data-pressed')).toBe(true);
    expect(slider.dataset.circular).toBe('true');

    detach();
    expect(slider.hasAttribute('data-circular')).toBe(false);
    expect(slider.hasAttribute('data-pressed')).toBe(false);
  });

  test('marks elongated capsule options as non-circular', () => {
    const { track, slider } = createTrack([
      { width: 88, left: 0, height: 32 },
      { width: 72, left: 91, height: 32 },
    ]);

    const detach = attachSegmentedControlSlider(track);
    expect(slider.dataset.circular).toBe('false');
    detach();
  });

  test('settles a quick drag without a click on the starting option', async () => {
    const { win, track, slider, buttons } = createTrack([
      { width: 32, left: 0, height: 32 },
      { width: 32, left: 35, height: 32 },
    ]);
    Object.defineProperty(track, 'offsetWidth', { configurable: true, get: () => 67 });
    Object.defineProperty(track, 'setPointerCapture', { value: () => undefined });
    Object.defineProperty(track, 'hasPointerCapture', { value: () => false });
    track.getBoundingClientRect = () =>
      ({ top: 0, bottom: 32, left: 0, right: 67, width: 67, height: 32, x: 0, y: 0 }) as DOMRect;
    const clicks: string[] = [];
    buttons[0]?.addEventListener('click', () => clicks.push('first'));
    buttons[1]?.addEventListener('click', () => {
      clicks.push('second');
      buttons[0]?.setAttribute('aria-checked', 'false');
      buttons[1]?.setAttribute('aria-checked', 'true');
    });

    const detach = attachSegmentedControlSlider(track);
    buttons[0]?.dispatchEvent(
      new win.PointerEvent('pointerdown', {
        isPrimary: true,
        button: 0,
        pointerId: 1,
        clientX: 10,
        clientY: 16,
        bubbles: true,
      }) as unknown as Parameters<NonNullable<(typeof buttons)[0]>['dispatchEvent']>[0],
    );
    win.dispatchEvent(
      new win.PointerEvent('pointermove', {
        pointerId: 1,
        clientX: 60,
        clientY: 16,
        bubbles: true,
      }),
    );
    win.dispatchEvent(
      new win.PointerEvent('pointerup', {
        pointerId: 1,
        clientX: 60,
        clientY: 16,
        bubbles: true,
      }),
    );

    expect(clicks).toEqual(['second']);
    const nativeClick = new win.MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      detail: 1,
    });
    buttons[0]?.dispatchEvent(nativeClick);
    expect(nativeClick.defaultPrevented).toBe(true);
    expect(clicks).toEqual(['second']);
    await new Promise<void>((resolve) => {
      win.requestAnimationFrame(() => resolve());
    });
    expect(slider.style.getPropertyValue('--segment-active-offset')).toBe('35px');
    expect(slider.hasAttribute('data-dragging')).toBe(false);
    detach();
  });

  for (const kind of ['theme-reveal', 'material-fade']) {
    test(`${kind} keeps the pressed destination through capture and delayed radio commit`, async () => {
      const { win, track, slider, buttons } = createTrack([
        { width: 32, left: 0, height: 32 },
        { width: 32, left: 35, height: 32 },
      ]);
      const detach = attachSegmentedControlSlider(track);
      const root = win.document.documentElement;
      const offset = () => slider.style.getPropertyValue('--segment-active-offset');
      const frame = () =>
        new Promise<void>((resolve) => win.requestAnimationFrame(() => resolve()));
      const pointer = { isPrimary: true, button: 0, pointerId: 1, bubbles: true };
      buttons[1]?.dispatchEvent(new win.PointerEvent('pointerdown', pointer));
      await frame();
      expect(offset()).toBe('35px');
      win.dispatchEvent(new win.PointerEvent('pointerup', pointer));
      root.setAttribute('data-neoverse-appearance-motion', kind);
      root.setAttribute('data-neoverse-theme-view-transitioning', '');
      await frame();
      expect(offset()).toBe('35px');
      root.removeAttribute('data-neoverse-theme-view-transitioning');
      await Promise.resolve();
      expect(offset()).toBe('35px');
      buttons[0]?.setAttribute('aria-checked', 'false');
      buttons[1]?.setAttribute('aria-checked', 'true');
      await frame();
      expect(offset()).toBe('35px');
      expect(slider.hasAttribute('data-pressed')).toBe(false);
      detach();
    });
  }
  test('commits the destination immediately while an appearance snapshot is active', async () => {
    const { win, track, slider, buttons } = createTrack([
      { width: 32, left: 0, height: 32 },
      { width: 32, left: 35, height: 32 },
    ]);
    const nextFrame = () =>
      new Promise<void>((resolve) => {
        win.requestAnimationFrame(() => resolve());
      });

    const detach = attachSegmentedControlSlider(track);
    expect(slider.hasAttribute('data-instant')).toBe(false);

    win.document.documentElement.setAttribute('data-neoverse-appearance-motion', 'theme-reveal');
    buttons[0]?.setAttribute('aria-checked', 'false');
    buttons[1]?.setAttribute('aria-checked', 'true');
    await nextFrame();
    await nextFrame();

    expect(slider.hasAttribute('data-instant')).toBe(true);
    expect(slider.style.getPropertyValue('--segment-active-offset')).toBe('35px');

    win.document.documentElement.removeAttribute('data-neoverse-appearance-motion');
    await nextFrame();
    await nextFrame();

    expect(slider.hasAttribute('data-instant')).toBe(false);
    detach();
  });

  test('defers locale thumb movement until the outgoing snapshot releases without snapping', async () => {
    const { win, track, slider, buttons } = createTrack([
      { width: 32, left: 0, height: 32 },
      { width: 32, left: 35, height: 32 },
    ]);
    const nextFrame = () =>
      new Promise<void>((resolve) => {
        win.requestAnimationFrame(() => resolve());
      });

    const detach = attachSegmentedControlSlider(track);
    expect(slider.style.getPropertyValue('--segment-active-offset')).toBe('0px');

    win.document.documentElement.setAttribute('data-neoverse-appearance-motion', 'locale');
    win.document.documentElement.setAttribute('data-neoverse-theme-view-transitioning', '');
    buttons[0]?.setAttribute('aria-checked', 'false');
    buttons[1]?.setAttribute('aria-checked', 'true');
    await nextFrame();
    await nextFrame();

    expect(slider.hasAttribute('data-instant')).toBe(false);
    expect(slider.style.getPropertyValue('--segment-active-offset')).toBe('0px');

    win.document.documentElement.removeAttribute('data-neoverse-theme-view-transitioning');
    await nextFrame();
    await nextFrame();

    expect(slider.hasAttribute('data-instant')).toBe(false);
    expect(slider.style.getPropertyValue('--segment-active-offset')).toBe('35px');
    detach();
  });

  test('finishes in-flight geometric transitions when theme reveal starts without cutting off background tint', async () => {
    const { win, track, slider, buttons } = createTrack([
      { width: 32, left: 0, height: 32 },
      { width: 32, left: 35, height: 32 },
    ]);
    const finished: string[] = [];
    const running = ['translate', 'width', 'scale', 'background-color'].map((property) => {
      const transition = {
        transitionProperty: property,
        active: true,
        finish: () => {
          transition.active = false;
          finished.push(property);
        },
      };
      return transition;
    });
    (slider as unknown as { getAnimations: () => unknown[] }).getAnimations = () =>
      running.filter((transition) => transition.active);

    const detach = attachSegmentedControlSlider(track);
    buttons[0]?.setAttribute('aria-checked', 'false');
    buttons[1]?.setAttribute('aria-checked', 'true');
    win.document.documentElement.setAttribute('data-neoverse-appearance-motion', 'theme-reveal');
    await Promise.resolve();

    expect(slider.hasAttribute('data-instant')).toBe(true);
    expect(slider.style.getPropertyValue('--segment-active-offset')).toBe('35px');
    expect(finished).toEqual(['translate', 'width', 'scale']);
    detach();
  });
});
