import { afterEach, expect, test } from 'bun:test';
import { animateDisclosure } from './index.js';
import { closeMotionDom, motionBox, motionDom } from './motion.test-support.js';

afterEach(closeMotionDom);

function region({ hidden = false, height = 120, reduced = false } = {}) {
  const { document } = motionDom(reduced);
  const element = motionBox(document.body, 300, height);
  element.hidden = hidden;
  element.style.setProperty('--neoverse-motion-state-duration', '240ms');
  element.style.setProperty('--neoverse-motion-state-easing', 'cubic-bezier(0.22, 1, 0.36, 1)');
  Object.defineProperty(element, 'scrollHeight', { configurable: true, value: height });
  return element;
}

test('expands from zero, reuses the active animation and releases its inline styles', async () => {
  const element = region({ hidden: true });
  const animation = animateDisclosure(element, true);
  expect(animateDisclosure(element, true)).toBe(animation);
  expect(element.hidden).toBe(false);
  expect(element.animations).toHaveLength(1);
  expect(element.animations[0]?.keyframes).toEqual([{ height: '0px' }, { height: '120px' }]);
  expect(element.animations[0]?.options).toMatchObject({
    duration: 240,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    fill: 'both',
  });
  element.animations[0]?.finish();
  await animation.finished;
  expect(element.style.height).toBe('');
  expect(element.style.overflow).toBe('');
  expect(element.hidden).toBe(false);
  expect(element.hasAttribute('inert')).toBe(false);
  expect(element.hasAttribute('aria-hidden')).toBe(false);
});

test('guards a collapsing region immediately, then hides and restores the author height', async () => {
  const element = region({ height: 88 });
  element.style.height = '12rem';
  const animation = animateDisclosure(element, false);
  expect(element.animations[0]?.keyframes).toEqual([{ height: '88px' }, { height: '0px' }]);
  expect(element.getAttribute('inert')).toBe('');
  expect(element.getAttribute('aria-hidden')).toBe('true');
  expect(element.hidden).toBe(false);
  element.animations[0]?.finish();
  await animation.finished;
  expect(element.hidden).toBe(true);
  expect(element.style.height).toBe('12rem');
  expect(element.style.overflow).toBe('');
});

test('continues an interrupted run from the height currently on screen', async () => {
  const element = region({ hidden: true });
  animateDisclosure(element, true);
  element.rect.height = 42;
  const closing = animateDisclosure(element, false);
  expect(element.animations[1]?.keyframes).toEqual([{ height: '42px' }, { height: '0px' }]);
  element.animations[1]?.finish();
  await closing.finished;
  expect(element.hidden).toBe(true);
});

test.each(['disabled', 'reduced'])('collapses instantly with %s motion', async (mode) => {
  const element = region({ reduced: mode === 'reduced' });
  await animateDisclosure(element, false, { animate: mode !== 'disabled' }).finished;
  expect(element.animations).toHaveLength(0);
  expect(element.hidden).toBe(true);
});

test('immediate updates skip computed styles and layout reads even during interruption', async () => {
  const element = region({ hidden: true });
  animateDisclosure(element, true);
  const unexpectedRead = () => {
    throw new Error('Unexpected style or layout read');
  };
  globalThis.getComputedStyle = unexpectedRead;
  for (const name of ['offsetHeight', 'scrollHeight']) {
    Object.defineProperty(element, name, { get: unexpectedRead });
  }
  await animateDisclosure(element, false, { animate: false }).finished;
  expect(element.hidden).toBe(true);
  expect(element.animations).toHaveLength(1);
  expect(element.animations[0]?.canceled).toBe(1);
});

test('cancel pins the current frame and reopening releases the temporary height', async () => {
  const element = region();
  const closing = animateDisclosure(element, false);
  element.rect.height = 37;
  closing.cancel();
  expect(element.style.height).toBe('37px');
  const opening = animateDisclosure(element, true);
  expect(element.animations[1]?.keyframes).toEqual([{ height: '37px' }, { height: '120px' }]);
  element.animations[1]?.finish();
  await opening.finished;
  expect(element.style.height).toBe('');
  expect(element.hidden).toBe(false);
  expect(element.hasAttribute('inert')).toBe(false);
});
