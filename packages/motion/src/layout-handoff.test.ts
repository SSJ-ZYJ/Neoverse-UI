import { afterEach, expect, mock, test } from 'bun:test';
import {
  attachLayoutHandoff,
  cancelLayoutHandoff,
  captureLayoutHandoff,
  layoutHandoffAttribute,
  layoutHandoffResizeAttribute,
  reconcileLayoutHandoff,
} from './index.js';
import { closeMotionDom, motionBox, motionDom } from './motion.test-support.js';

afterEach(closeMotionDom);

function panel() {
  const root = document.body.appendChild(document.createElement('div'));
  root.style.setProperty('--neoverse-motion-spatial-duration', '240ms');
  const started = mock();
  root.addEventListener('neoverse-motion-start', started);
  function landmark(key: string, x: number, y: number, height = 36) {
    const item = motionBox(root, 120, height, x, y);
    item.setAttribute(layoutHandoffAttribute, key);
    return item;
  }
  return { root, landmark, started };
}

test('animates variable-height regions first without double-translating flow siblings', () => {
  motionDom();
  const before = panel();
  before.landmark('docs-heading', 32, 32, 112);
  before.landmark('docs-body', 32, 168, 420);
  const snapshot = captureLayoutHandoff(before.root);
  const { root, landmark, started } = panel();
  const heading = landmark('docs-heading', 32, 32, 148);
  heading.setAttribute(layoutHandoffResizeAttribute, '');
  const body = landmark('docs-body', 32, 204, 600);
  // Starting the height fill immediately shifts the following block back into place.
  body.getBoundingClientRect = () =>
    heading.animations.length ? new window.DOMRect(32, 168, 120, 600) : body.rect;

  const handle = reconcileLayoutHandoff(root, snapshot);
  expect(handle.animations).toHaveLength(1);
  expect(heading.animations[0]?.keyframes).toEqual([
    { height: '112px', overflow: 'clip' },
    { height: '148px', overflow: 'clip' },
  ]);
  expect(body.animations).toHaveLength(0);
  expect(started).toHaveBeenCalledTimes(1);
  handle.cancel();
});

test('FLIP-glides displaced controls, skips subpixel changes and cancels on resize', () => {
  const { win } = motionDom();
  const before = panel();
  before.landmark('toolbar-material', 800, 16);
  before.landmark('explorer-body', 20, 180);
  const snapshot = captureLayoutHandoff(before.root);
  const { root, landmark } = panel();
  const material = landmark('toolbar-material', 824, 16);
  const explorer = landmark('explorer-body', 20, 180.5);

  expect(reconcileLayoutHandoff(root, snapshot).animations).toHaveLength(1);
  expect(material.animations[0]?.keyframes).toEqual([
    { transform: 'translate3d(-24px, 0px, 0)' },
    { transform: 'none' },
  ]);
  expect(explorer.animations).toHaveLength(0);
  win.dispatchEvent(new Event('resize'));
  expect(material.animations[0]?.canceled).toBe(1);
});

test('replacing a handoff cannot cancel another root or lose the replacement on settle', async () => {
  const { win } = motionDom();
  const previous = new Map([['title', new win.DOMRect(0, 0, 120, 60)]]);
  const options = { attribute: 'data-key' };
  function titlePanel() {
    const { root } = panel();
    const title = motionBox(root, 120, 60, 0, 12);
    title.setAttribute(options.attribute, 'title');
    return { root, animations: title.animations };
  }
  const first = titlePanel();
  const second = titlePanel();
  const original = attachLayoutHandoff(first.root, previous, options);
  const concurrent = attachLayoutHandoff(second.root, previous, options);
  const replacement = attachLayoutHandoff(first.root, previous, options);
  expect(first.animations[0]?.canceled).toBe(1);
  await original.finished;
  expect(first.animations[1]?.canceled).toBe(0);
  cancelLayoutHandoff(first.root);
  await replacement.finished;
  expect(first.animations[1]?.canceled).toBe(1);
  expect(second.animations[0]?.canceled).toBe(0);

  second.animations[0]?.finish();
  await concurrent.finished;
  cancelLayoutHandoff(second.root);
  win.dispatchEvent(new Event('resize'));
  expect(second.animations[0]?.canceled).toBe(1);
  expect(first.animations.map((run) => run.canceled)).toEqual([1, 1]);
});

test('skips animation under prefers-reduced-motion', () => {
  motionDom(true);
  const { root, landmark, started } = panel();
  const heading = landmark('docs-heading', 32, 32, 112);
  heading.setAttribute(layoutHandoffResizeAttribute, '');
  const snapshot = captureLayoutHandoff(root);
  heading.rect.height = 150;
  expect(reconcileLayoutHandoff(root, snapshot).animations).toHaveLength(0);
  expect(heading.animations).toHaveLength(0);
  expect(started).not.toHaveBeenCalled();
});
