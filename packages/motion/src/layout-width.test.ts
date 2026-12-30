import { afterEach, expect, test } from 'bun:test';
import { animateLayoutWidths, captureLayoutWidths, createDockWidthMotion } from './index.js';
import { closeMotionDom, motionBox, motionDom, nextFrame } from './motion.test-support.js';

afterEach(closeMotionDom);

function widthBox(width: number, parent = document.body) {
  const box = motionBox(parent, width);
  box.style.width = `${width}px`;
  box.style.setProperty('--neoverse-motion-spatial-duration', '420ms');
  box.style.setProperty('--neoverse-motion-spatial-easing', 'cubic-bezier(0.16, 1, 0.3, 1)');
  return box;
}

test('a Dock resumes at the interrupted width and releases on resize', async () => {
  const { win } = motionDom();
  const group = document.body.appendChild(document.createElement('div'));
  const item = widthBox(120, group);
  item.className = 'ui-navigation-item';
  const widths = createDockWidthMotion();
  widths.capture(group);
  item.style.width = '65px';
  widths.animate();

  item.style.width = '98px';
  widths.capture(group);
  expect(item.animations[0]?.canceled).toBe(1);
  item.style.width = '155px';
  widths.animate();
  expect(item.animations[1]?.keyframes).toEqual([{ width: '98px' }, { width: '155px' }]);
  await nextFrame(win);
  expect(item.style.overflow).toBe('clip');
  win.dispatchEvent(new Event('resize'));
  expect(item.animations[1]?.canceled).toBe(1);
  expect(item.style.overflow).toBe('');
});

test('captures only the boxes that are currently laid out', () => {
  motionDom();
  const visible = widthBox(120);
  const samples = captureLayoutWidths([visible, widthBox(0), null, undefined]);
  expect(samples).toEqual([{ element: visible, width: '120px' }]);
});

test('samples all natural widths before animating and restores expanding copy on cancel', async () => {
  motionDom();
  const brand = widthBox(80);
  const navigation = widthBox(240);
  brand.style.overflow = 'hidden';
  const samples = captureLayoutWidths([brand, navigation]);
  brand.style.width = '104px';
  navigation.style.width = '210px';
  // The first fill changes the space available to the other grid column.
  const animate = brand.animate.bind(brand);
  brand.animate = (frames, timing) => {
    navigation.style.width = '234px';
    return animate(frames, timing);
  };

  const handle = animateLayoutWidths(samples);
  expect(handle.animations).toHaveLength(2);
  expect(brand.animations[0]?.keyframes).toEqual([{ width: '80px' }, { width: '104px' }]);
  expect(brand.animations[0]?.options).toEqual({
    duration: 420,
    fill: 'both',
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
  });
  expect(navigation.animations[0]?.keyframes).toEqual([{ width: '240px' }, { width: '210px' }]);
  expect(navigation.style.whiteSpace).toBe('');
  expect(navigation.style.overflow).toBe('');
  expect(brand.style.whiteSpace).toBe('nowrap');
  expect(brand.style.overflow).toBe('clip');

  handle.cancel();
  expect(brand.style.whiteSpace).toBe('');
  expect(brand.style.overflow).toBe('hidden');
  expect(brand.animations[0]?.canceled).toBe(1);
  expect(navigation.animations[0]?.canceled).toBe(1);
  await expect(handle.finished).resolves.toBeUndefined();
});

test('restores inline styles when the width run finishes', async () => {
  motionDom();
  const box = widthBox(100);
  const samples = captureLayoutWidths([box]);
  box.style.width = '160px';
  const handle = animateLayoutWidths(samples);
  expect(box.style.whiteSpace).toBe('nowrap');
  box.animations[0]?.finish();
  await handle.finished;
  expect(box.style.whiteSpace).toBe('');
  expect(box.style.overflow).toBe('');
});

test('honours a custom tolerance', () => {
  motionDom();
  const box = widthBox(100);
  const samples = captureLayoutWidths([box]);
  box.style.width = '102px';
  expect(animateLayoutWidths(samples, { tolerance: 3 }).animations).toHaveLength(0);
  const handle = animateLayoutWidths(samples);
  expect(handle.animations).toHaveLength(1);
  handle.cancel();
});

test('skips unchanged boxes and those without a usable duration token or animation API', () => {
  motionDom();
  const still = widthBox(100);
  const inert = widthBox(100);
  const unchanged = widthBox(100);
  const samples = captureLayoutWidths([still, inert, unchanged]);
  still.style.setProperty('--neoverse-motion-spatial-duration', '0ms');
  Object.defineProperty(inert, 'animate', { value: undefined });
  still.style.width = '160px';
  inert.style.width = '160px';
  expect(animateLayoutWidths(samples).animations).toHaveLength(0);
  for (const box of [still, inert, unchanged]) expect(box.animations).toHaveLength(0);
});

test('skips the motion under reduced motion', () => {
  motionDom(true);
  const box = widthBox(100);
  const samples = captureLayoutWidths([box]);
  box.style.width = '160px';
  expect(animateLayoutWidths(samples).animations).toHaveLength(0);
  expect(box.animations).toHaveLength(0);
});
