import { afterEach, expect, test } from 'bun:test';
import { attachLayoutReflow } from './layout/layout-reflow.js';
import { closeMotionDom, motionBox, motionDom, nextFrame } from './motion.test-support.js';

afterEach(closeMotionDom);

test('reflow honors reduced motion before an existing media listener receives the change', async () => {
  const { win, document, replace } = motionDom();
  let reduced = false;
  // Existing queries remain stale until the change notification.
  replace(win, 'matchMedia', () => Object.assign(new win.EventTarget(), { matches: reduced }));
  const root = motionBox(document.body, 100, 100);
  root.style.setProperty('--neoverse-motion-spatial-duration', '200ms');
  const child = motionBox(root, 100, 40, 0, 40);
  const detach = attachLayoutReflow(root, root, '*');
  reduced = true;
  child.rect.y = 0;
  root.append('loading');
  await nextFrame(win);
  expect(child.animations).toHaveLength(0);
  expect(root.animations).toHaveLength(0);
  reduced = false;
  child.rect.y = 40;
  root.lastChild?.remove();
  await nextFrame(win);
  expect(child.animations).toHaveLength(1);
  child.animations[0]?.finish();
  detach();
});
