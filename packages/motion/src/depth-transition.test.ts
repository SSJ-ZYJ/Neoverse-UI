import { afterEach, expect, test } from 'bun:test';
import { Window as TestWindow } from 'happy-dom';
import { captureDepthTransition, stopDepthTransition } from './index.js';

let browser: TestWindow | undefined;
let restoreAnimate: (() => void) | undefined;
const originalGetComputedStyle = Object.getOwnPropertyDescriptor(globalThis, 'getComputedStyle');

afterEach(async () => {
  restoreAnimate?.();
  restoreAnimate = undefined;
  await browser?.happyDOM.close();
  if (originalGetComputedStyle) {
    Object.defineProperty(globalThis, 'getComputedStyle', originalGetComputedStyle);
  } else {
    Reflect.deleteProperty(globalThis, 'getComputedStyle');
  }
});

function scene(reducedMotion = false) {
  browser = new TestWindow();
  const view = browser as unknown as Window & typeof globalThis;
  const calls: {
    frames: Keyframe[];
    options: KeyframeAnimationOptions;
    target: HTMLElement;
    canceled: boolean;
  }[] = [];
  Object.defineProperty(globalThis, 'getComputedStyle', {
    configurable: true,
    value: view.getComputedStyle.bind(view),
  });
  Object.defineProperty(view, 'matchMedia', {
    configurable: true,
    value: () => ({
      matches: reducedMotion,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  });
  const prototype = view.HTMLElement.prototype;
  const originalAnimate = Object.getOwnPropertyDescriptor(prototype, 'animate');
  Object.defineProperty(prototype, 'animate', {
    configurable: true,
    writable: true,
    value(this: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) {
      const run = { frames, options, target: this, canceled: false };
      calls.push(run);
      return {
        finished: new Promise(() => undefined),
        cancel() {
          run.canceled = true;
        },
      };
    },
  });
  restoreAnimate = () => {
    if (originalAnimate) Object.defineProperty(prototype, 'animate', originalAnimate);
    else Reflect.deleteProperty(prototype, 'animate');
  };

  const live = view.document.createElement('div');
  const layer = view.document.createElement('div');
  live.innerHTML = '<button id="year" name="year">2026</button>';
  live.style.setProperty('--neoverse-motion-spatial-duration', '420ms');
  Object.defineProperties(live, { offsetWidth: { value: 280 }, offsetHeight: { value: 180 } });
  view.document.body.append(live, layer);
  return { live, layer, calls };
}

test('local depth zoom hands off between two views without overlapping their text', () => {
  const { live, layer, calls } = scene();
  const play = captureDepthTransition(live, layer);
  live.textContent = 'November';
  play?.();

  const [out, incoming] = calls;
  expect(out?.target.textContent).toBe('2026');
  expect(out?.target.inert).toBe(true);
  expect(out?.target.querySelector('[id], [name]')).toBeNull();
  expect(incoming?.target).toBe(live);
  expect(Number(out?.frames[1]?.scale)).toBeGreaterThan(1);
  expect(Number(incoming?.frames[0]?.scale)).toBeLessThan(1);
  expect(Number(incoming?.options.delay)).toBeGreaterThan(Number(out?.options.duration));
  stopDepthTransition(layer);
  expect(layer.childElementCount).toBe(0);
  expect(calls.every((run) => run.canceled)).toBe(true);
});

test('backward local depth reverses the zoom', () => {
  const { live, layer, calls } = scene();
  captureDepthTransition(live, layer, { direction: 'backward' })?.();
  expect(Number(calls[0]?.frames[1]?.scale)).toBeLessThan(1);
  expect(Number(calls[1]?.frames[0]?.scale)).toBeGreaterThan(1);
  stopDepthTransition(layer);
});

test('reduced motion leaves the content untouched', () => {
  const { live, layer, calls } = scene(true);
  expect(captureDepthTransition(live, layer)).toBeUndefined();
  expect(layer.childElementCount).toBe(0);
  expect(calls).toHaveLength(0);
});
