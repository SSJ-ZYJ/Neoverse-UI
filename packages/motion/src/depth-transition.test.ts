import { afterEach, expect, test } from 'bun:test';
import { captureDepthTransition, stopDepthTransition } from './index.js';
import {
  type AnimatedElement,
  closeMotionDom,
  motionBox,
  motionDom,
} from './motion.test-support.js';

afterEach(closeMotionDom);

function scene(reduced = false) {
  const { document } = motionDom(reduced);
  const live = motionBox(document.body, 280, 180);
  const layer = document.body.appendChild(document.createElement('div'));
  live.innerHTML = '<button id="year" name="year">2026</button>';
  live.style.setProperty('--neoverse-motion-spatial-duration', '420ms');
  return { live, layer };
}

test('local depth zoom hands off between two views without overlapping their text', () => {
  const { live, layer } = scene();
  const play = captureDepthTransition(live, layer);
  live.textContent = 'November';
  play?.();
  const copy = layer.querySelector<AnimatedElement>('div');
  expect(copy?.textContent).toBe('2026');
  expect(copy?.inert).toBe(true);
  expect(copy?.querySelector('[id], [name]')).toBeNull();
  const out = copy?.animations[0];
  const incoming = live.animations[0];
  expect(Number(out?.keyframes[1]?.scale)).toBeGreaterThan(1);
  expect(Number(incoming?.keyframes[0]?.scale)).toBeLessThan(1);
  expect(Number(incoming?.options.delay)).toBeGreaterThan(Number(out?.options.duration));
  stopDepthTransition(layer);
  expect(layer.childElementCount).toBe(0);
  expect(out?.canceled).toBe(1);
  expect(incoming?.canceled).toBe(1);
});

test('backward local depth reverses the zoom', () => {
  const { live, layer } = scene();
  captureDepthTransition(live, layer, { direction: 'backward' })?.();
  const copy = layer.querySelector<AnimatedElement>('div');
  expect(Number(copy?.animations[0]?.keyframes[1]?.scale)).toBeLessThan(1);
  expect(Number(live.animations[0]?.keyframes[0]?.scale)).toBeGreaterThan(1);
  stopDepthTransition(layer);
});

test('reduced motion leaves the content untouched', () => {
  const { live, layer } = scene(true);
  expect(captureDepthTransition(live, layer)).toBeUndefined();
  expect(layer.childElementCount).toBe(0);
  expect(live.animations).toHaveLength(0);
});
