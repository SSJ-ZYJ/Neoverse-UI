import { describe, expect, it, vi } from 'vitest';
import { MotionBounds, needsEdgeFrame } from '../../motion-tracking';
import { clipSurfaceRect } from '../../overflow-clip';
import {
  addBox,
  addGlass,
  flushMutations,
  mockAnimation,
  mockDocumentMethod,
  mountScene,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

const cardBox = { left: 100, top: 100, width: 200, height: 200 };
const styleFor = (overrides: Record<string, string>): CSSStyleDeclaration =>
  ({
    overflow: 'visible',
    overflowX: 'visible',
    overflowY: 'visible',
    clipPath: 'none',
    position: 'relative',
    ...overrides,
  }) as unknown as CSSStyleDeclaration;

describe('Glass clipping and transition lifecycle', () => {
  registerGlassRendererSuiteHooks();

  it('clips a scrolling rim only where it can enter a rounded ancestor corner', () => {
    const outer = addBox('section', { left: 10, top: 20, width: 140, height: 80 });
    const glass = document.createElement('article');
    outer.style.cssText = 'overflow: hidden; border-radius: 20px 20px 0 0';
    outer.append(glass);
    const cache = new Map();
    const top = clipSurfaceRect(
      glass,
      { left: 5, top: 12, right: 80, bottom: 72 },
      0,
      window,
      cache,
    );
    expect(top.contours).toMatchObject([{ left: 10, top: 20, radii: [20, 0, 0, 20] }]);
    const bottom = clipSurfaceRect(
      glass,
      { left: 5, top: 65, right: 80, bottom: 120 },
      0,
      window,
      cache,
    );
    expect(bottom.bottom).toBe(100);
    expect(bottom.contours).toBeUndefined();
    expect(outer.getBoundingClientRect).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['relative', 'none', true],
    ['fixed', 'none', false],
    ['fixed', 'scale(1)', true],
  ] as const)(
    'clips a %s surface to an inset within a %s ancestor only for its containing block',
    (position, transform, clipped) => {
      const wrapper = addBox('div', { left: 20, top: 30, width: 200, height: 200 });
      const card = addGlass({ left: 40, top: 20, width: 180, height: 240 }, wrapper);
      const styles = new Map<Element, CSSStyleDeclaration>([
        [wrapper, styleFor({ clipPath: 'inset(10px 20px 30px 40px)', transform })],
        [card, styleFor({ position })],
      ]);
      const clip = clipSurfaceRect(
        card,
        card.getBoundingClientRect(),
        0,
        window,
        new Map(),
        (el) => styles.get(el) ?? getComputedStyle(el),
      );
      expect(clip).toMatchObject(
        clipped
          ? { left: 60, top: 40, right: 200, bottom: 200 }
          : { left: 40, top: 20, right: 220, bottom: 260 },
      );
    },
  );

  it.each([
    ['clip-path', 'circle(40%)'],
    ['clip-path', 'polygon(0 0, 100% 0, 0 100%)'],
    ['clip-path', 'inset(2px round 24px)'],
    ['clip-path', 'inset(calc(10% + 2px))'],
    ['perspective', '640px'],
    ['transform', 'perspective(600px) rotateY(35deg)'],
    ['transform', 'matrix3d(1,0,0,0,0,0.6,0.8,0,0,-0.8,0.6,0,0,0,0,1)'],
    ['filter', 'brightness(0.7)'],
    ['filter', 'blur(2px) contrast(1.2)'],
  ])('keeps the rim inside an ancestor with %s: %s without switching siblings', (key, value) => {
    const wrapper = addBox('section', cardBox);
    const clipped = addGlass(cardBox, wrapper);
    const sibling = addGlass({ left: 400 });
    const { gl, renderer } = mountScene();
    gl.drawArrays.mockClear();
    wrapper.style.setProperty(key, value);
    renderer.refresh();
    expect(clipped.dataset.neoverseGlassEdgePass).toBe('css');
    expect(sibling.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    wrapper.style.removeProperty(key);
    gl.drawArrays.mockClear();
    renderer.refresh();
    expect(clipped.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    wrapper.style.setProperty(key, value);
    renderer.refresh();
    renderer.destroy();
    expect(clipped.dataset.neoverseGlassEdgePass).toBeUndefined();
  });

  it.each([
    ['mask-image', 'linear-gradient(black, transparent)'],
    ['clip-path', 'inset(3px)'],
    ['rotate', 'x 20deg'],
  ])('keeps the edge under the surface’s own %s as the effect changes', (key, value) => {
    const glass = addGlass();
    addGlass({ left: 400 });
    glass.style.setProperty(key, value);
    const { gl, renderer } = mountScene();
    expect(glass.dataset.neoverseGlassEdgePass).toBe('css');
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    glass.style.removeProperty(key);
    renderer.refresh();
    expect(glass.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(gl.drawArrays).toHaveBeenCalledTimes(3);
  });

  it('keeps fixed edges under a non-scrolling mask and preserves authored CSS passes', () => {
    const wrapper = addBox('section', cardBox);
    wrapper.style.maskImage = 'linear-gradient(black, transparent)';
    const fixed = addGlass(cardBox, wrapper);
    fixed.style.position = 'fixed';
    const local = addGlass(cardBox, wrapper);
    local.dataset.neoverseGlassEdgePass = 'css';
    addGlass({ left: 400 });
    const { gl, renderer } = mountScene();
    expect(fixed.dataset.neoverseGlassEdgePass).toBe('css');
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    wrapper.style.maskImage = 'none';
    renderer.refresh();
    expect(fixed.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(local.dataset.neoverseGlassEdgePass).toBe('css');
  });

  it('tracks non-topmost explicit occluders between sample points and refreshes on movement', () => {
    const card = addGlass(cardBox);
    const box = { left: 98, top: 120, width: 30, height: 40 };
    const occluder = addBox('aside', box);
    occluder.dataset.neoverseGlassOccluder = '';
    occluder.style.pointerEvents = 'auto';
    const hitTest = vi.fn((x: number, y: number) => {
      const rect = occluder.getBoundingClientRect();
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
        ? [occluder, card]
        : [card];
    });
    mockDocumentMethod('elementsFromPoint', hitTest);
    const { gl, renderer } = mountScene({ maxDevicePixelRatio: 1 });
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_occluder_count' }, 1);
    gl.drawArrays.mockClear();
    hitTest.mockClear();

    // Layout alone must invalidate the cache even without attribute mutations.
    setRect(occluder, { ...box, top: 70 });
    renderer.refresh(false);
    expect(gl.drawArrays).toHaveBeenCalled();
    expect(hitTest).toHaveBeenCalledWith(114, 105);
  });

  it('rechecks both ends of a moving plate without probing distant stationary corners', async () => {
    const cards = [10, 160, 340].map((left) =>
      addBox('article', { left, top: 30, width: 120, height: 90 }, 'material-glass-elevated'),
    );
    const plate = addBox(
      'button',
      { left: 10, top: 20, width: 60, height: 40 },
      'material-glass-subtle',
    );
    plate.style.transform = 'translateX(0px)';
    const stack = [plate, ...cards];
    const hitTest = vi.fn((x: number, y: number) =>
      stack.filter((node) => {
        const box = node.getBoundingClientRect();
        return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
      }),
    );
    mockDocumentMethod('elementsFromPoint', hitTest);
    const { gl, frames } = mountScene();
    frames.flush(16);
    hitTest.mockClear();
    gl.uniform1f.mockClear();
    setRect(plate, { left: 160, top: 20, width: 60, height: 40 });
    plate.style.transform = 'translateX(150px)';
    await flushMutations();
    frames.flush(48);
    const masks = gl.uniform1f.mock.calls
      .filter(([location]) => location?.name === 'u_occluder_count')
      .map(([, count]) => count);
    expect(masks.slice(-4)).toEqual([0, 1, 0, 0]);
    expect(hitTest.mock.calls.some(([x]) => x < 130)).toBe(true);
    expect(hitTest.mock.calls.some(([x]) => x >= 340)).toBe(false);

    // A simultaneous layout change must not be mistaken for local motion.
    plate.style.transform = 'translateX(160px)';
    plate.style.width = '100px';
    await flushMutations();
    frames.flush(96);
    expect(hitTest.mock.calls.some(([x]) => x >= 340)).toBe(true);
  });

  it('redraws and reprobes occlusion when the page view transition attribute changes', async () => {
    const card = addGlass(cardBox);
    const hitTest = vi.fn(() => [card]);
    mockDocumentMethod('elementsFromPoint', hitTest);
    const { gl, frames } = mountScene({ maxDevicePixelRatio: 1 });
    frames.flush(16);
    gl.drawArrays.mockClear();
    hitTest.mockClear();
    try {
      document.documentElement.setAttribute('data-neoverse-view-transitioning', '');
      await flushMutations();
      frames.flush(32);
      expect(gl.drawArrays).toHaveBeenCalled();
      expect(hitTest).toHaveBeenCalled();
    } finally {
      document.documentElement.removeAttribute('data-neoverse-view-transitioning');
    }
    hitTest.mockClear();
    await flushMutations();
    frames.flush(48);
    expect(hitTest).toHaveBeenCalled();
  });

  it('repaints edges while fixed non-glass chrome translates over a stationary surface', () => {
    addGlass(cardBox);
    const box = { left: 100, top: 40, width: 200, height: 30 };
    const header = addBox('div', box);
    header.style.position = 'fixed';
    let active = true;
    const animation = mockAnimation(header, [
      { transform: 'translateY(0px)' },
      { transform: 'translateY(-30px)' },
    ]);
    mockDocumentMethod('getAnimations', () => (active ? [animation] : []));
    const { gl, frames } = mountScene({ maxDevicePixelRatio: 1 });
    frames.flush(16);
    gl.clear.mockClear();
    const start = new Event('transitionrun', { bubbles: true });
    header.dispatchEvent(Object.assign(start, { propertyName: 'transform' }));
    for (let step = 1; step <= 3; step += 1) {
      setRect(header, { ...box, top: 40 - step * 10 });
      frames.flush(16 + step * 16);
    }
    active = false;
    frames.flush(96);
    expect(gl.clear.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(frames.size()).toBe(0);
  });

  it('skips pure child transforms but keeps surface, layout and occluder motion', () => {
    const card = document.createElement('div');
    card.className = 'ui-card';
    const puck = document.createElement('span');
    card.append(puck);
    const fixedBar = document.createElement('header');
    fixedBar.style.position = 'fixed';
    const marker = document.createElement('div');
    marker.dataset.neoverseGlassOccluder = '';
    document.body.append(card, fixedBar, marker);
    setRect(card, cardBox);
    setRect(puck, cardBox);
    const bounds = new MotionBounds(new Set([card]));
    const context = {
      glassSelector: '.ui-card',
      occluderSelector: '[data-neoverse-glass-occluder]',
      getStyle: (el: Element) => getComputedStyle(el),
      isInTopLayer: () => false,
      observeVisualMotion: (target: Element) => bounds.reachesGlass(target),
    };
    const tracks = (target: Element, frame: Keyframe) =>
      needsEdgeFrame(mockAnimation(target, [frame]), context);
    expect(tracks(puck, { transform: 'translateX(10px)' })).toBe(false);
    expect(tracks(card, { transform: 'scale(0.98)' })).toBe(true);
    expect(tracks(fixedBar, { transform: 'translateY(-4px)' })).toBe(true);
    expect(tracks(marker, { translate: '4px 0' })).toBe(true);
    expect(tracks(puck, { transform: 'translateX(10px)', width: '20px' })).toBe(true);
  });
});
