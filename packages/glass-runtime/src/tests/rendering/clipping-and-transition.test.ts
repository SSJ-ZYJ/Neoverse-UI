import { describe, expect, it, vi } from 'vitest';
import { needsEdgeFrame } from '../../motion-tracking';
import { clipSurfaceRect } from '../../overflow-clip';
import { createFakeGl, installCanvasContext } from '../fake-webgl.test-support';
import {
  createTestRenderer,
  flushMutations,
  installFrameQueue,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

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
    const outer = document.createElement('section');
    const glass = document.createElement('article');
    outer.style.cssText = 'overflow: hidden; border-radius: 20px 20px 0 0';
    outer.append(glass);
    document.body.append(outer);
    setRect(outer, { left: 10, top: 20, width: 140, height: 80 });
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

  it('intersects non-fixed WebGL clips with an ancestor inset clip-path', () => {
    const wrapper = document.createElement('div');
    wrapper.style.clipPath = 'inset(10px 20px 30px 40px)';
    const card = document.createElement('article');
    card.className = 'material-glass-subtle';
    wrapper.append(card);
    document.body.append(wrapper);
    setRect(wrapper, { left: 20, top: 30, width: 200, height: 200 });
    setRect(card, { left: 40, top: 20, width: 180, height: 240 });

    const styles = new Map<Element, CSSStyleDeclaration>([
      [wrapper, styleFor({ clipPath: 'inset(10px 20px 30px 40px)' })],
      [card, styleFor({})],
    ]);
    const clip = clipSurfaceRect(
      card,
      card.getBoundingClientRect(),
      0,
      window,
      new Map(),
      (el) => styles.get(el) ?? getComputedStyle(el),
    );

    expect(clip).toMatchObject({ left: 60, top: 40, right: 200, bottom: 200 });
  });

  it('applies inset clip-path to fixed surfaces only inside a fixed containing block', () => {
    const wrapper = document.createElement('div');
    wrapper.style.clipPath = 'inset(10px 20px 30px 40px)';
    const card = document.createElement('article');
    card.className = 'material-glass-subtle';
    wrapper.append(card);
    document.body.append(wrapper);
    setRect(wrapper, { left: 20, top: 30, width: 200, height: 200 });
    setRect(card, { left: 40, top: 20, width: 180, height: 240 });

    const fixedCard = styleFor({ position: 'fixed' });
    const withoutBlock = clipSurfaceRect(
      card,
      card.getBoundingClientRect(),
      0,
      window,
      new Map(),
      (el) =>
        el === wrapper
          ? styleFor({ clipPath: 'inset(10px 20px 30px 40px)' })
          : el === card
            ? fixedCard
            : styleFor({}),
    );
    expect(withoutBlock).toMatchObject({ left: 40, top: 20, right: 220, bottom: 260 });

    const withBlock = clipSurfaceRect(
      card,
      card.getBoundingClientRect(),
      0,
      window,
      new Map(),
      (el) =>
        el === wrapper
          ? styleFor({ clipPath: 'inset(10px 20px 30px 40px)', transform: 'scale(1)' })
          : el === card
            ? fixedCard
            : styleFor({}),
    );
    expect(withBlock).toMatchObject({ left: 60, top: 40, right: 200, bottom: 200 });
  });

  it('tracks non-topmost explicit occluders between sample points and refreshes on movement', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const card = document.createElement('article');
    card.className = 'material-glass-subtle';
    const occluder = document.createElement('aside');
    occluder.setAttribute('data-neoverse-glass-occluder', '');
    occluder.style.pointerEvents = 'auto';
    document.body.append(card, occluder);
    setRect(card, { left: 100, top: 100, width: 200, height: 200 });
    let occluderTop = 120;
    vi.spyOn(occluder, 'getBoundingClientRect').mockImplementation(
      () =>
        ({
          left: 98,
          right: 128,
          top: occluderTop,
          bottom: occluderTop + 40,
          width: 30,
          height: 40,
          x: 98,
          y: occluderTop,
          toJSON: () => ({}),
        }) as DOMRect,
    );
    const hitTest = vi.fn((x: number, y: number) =>
      x >= 98 && x <= 128 && y >= occluderTop && y <= occluderTop + 40 ? [occluder, card] : [card],
    );
    Reflect.defineProperty(document, 'elementsFromPoint', {
      configurable: true,
      value: hitTest,
    });

    try {
      const renderer = createTestRenderer({ maxDevicePixelRatio: 1 });
      renderer.mount();
      expect(gl.uniform1f).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'u_occluder_count' }),
        1,
      );
      const drawsBefore = gl.drawArrays.mock.calls.length;
      hitTest.mockClear();

      // Pure layout movement without attribute mutations must still invalidate
      // the occlusion cache and repaint the non-forced refresh.
      occluderTop = 70;
      renderer.refresh(false);

      expect(gl.drawArrays.mock.calls.length).toBeGreaterThan(drawsBefore);
      expect(hitTest).toHaveBeenCalledWith(114, 105);
    } finally {
      Reflect.deleteProperty(document, 'elementsFromPoint');
    }
  });

  it('rechecks both ends of a moving plate without probing distant stationary corners', async () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const frames = installFrameQueue();
    const cards = [10, 160, 340].map((left) => {
      const card = document.createElement('article');
      card.className = 'material-glass-elevated';
      setRect(card, { left, top: 30, width: 120, height: 90 });
      document.body.append(card);
      return card;
    });
    const plate = document.createElement('button');
    plate.className = 'material-glass-subtle';
    plate.style.transform = 'translateX(0px)';
    setRect(plate, { left: 10, top: 20, width: 60, height: 40 });
    document.body.append(plate);
    const hitTest = vi.fn((x: number, y: number) =>
      [plate, ...cards].filter((node) => {
        const box = node.getBoundingClientRect();
        return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
      }),
    );
    Reflect.defineProperty(document, 'elementsFromPoint', { configurable: true, value: hitTest });
    try {
      const renderer = createTestRenderer();
      renderer.mount();
      frames.flush(16);
      hitTest.mockClear();
      gl.uniform1f.mockClear();
      setRect(plate, { left: 160, top: 20, width: 60, height: 40 });
      plate.style.transform = 'translateX(150px)';
      await flushMutations();
      frames.flush(48);
      const masks = gl.uniform1f.mock.calls
        .filter(
          ([location]) =>
            location &&
            typeof location === 'object' &&
            'name' in location &&
            location.name === 'u_occluder_count',
        )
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
    } finally {
      Reflect.deleteProperty(document, 'elementsFromPoint');
    }
  });

  it('redraws and reprobes occlusion when the page view transition attribute changes', async () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const frames = installFrameQueue();
    const card = document.createElement('article');
    card.className = 'material-glass-subtle';
    setRect(card, { left: 100, top: 100, width: 200, height: 200 });
    document.body.append(card);
    const hitTest = vi.fn(() => [card]);
    Reflect.defineProperty(document, 'elementsFromPoint', {
      configurable: true,
      value: hitTest,
    });

    const renderer = createTestRenderer({ maxDevicePixelRatio: 1 });
    renderer.mount();
    frames.flush(16);
    const drawsBefore = gl.drawArrays.mock.calls.length;
    hitTest.mockClear();

    try {
      document.documentElement.setAttribute('data-neoverse-view-transitioning', '');
      await flushMutations();
      frames.flush(32);
      expect(gl.drawArrays.mock.calls.length).toBeGreaterThan(drawsBefore);
      expect(hitTest.mock.calls.length).toBeGreaterThan(0);

      hitTest.mockClear();
      document.documentElement.removeAttribute('data-neoverse-view-transitioning');
      await flushMutations();
      frames.flush(48);
      expect(hitTest.mock.calls.length).toBeGreaterThan(0);
    } finally {
      document.documentElement.removeAttribute('data-neoverse-view-transitioning');
      Reflect.deleteProperty(document, 'elementsFromPoint');
    }
  });

  it('repaints edges while fixed non-glass chrome translates over a stationary surface', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const card = document.createElement('article');
    card.className = 'material-glass-subtle';
    setRect(card, { left: 100, top: 100, width: 200, height: 200 });
    const header = document.createElement('div');
    header.style.position = 'fixed';
    let headerTop = 40;
    vi.spyOn(header, 'getBoundingClientRect').mockImplementation(
      () =>
        ({
          left: 100,
          right: 300,
          top: headerTop,
          bottom: headerTop + 30,
          width: 200,
          height: 30,
          x: 100,
          y: headerTop,
          toJSON: () => ({}),
        }) as DOMRect,
    );
    document.body.append(card, header);

    let active = true;
    const animation = {
      playState: 'running',
      pending: false,
      effect: {
        pseudoElement: null,
        target: header,
        getKeyframes: () => [{ transform: 'translateY(0px)' }, { transform: 'translateY(-30px)' }],
        getComputedTiming: () => ({}),
      },
    } as unknown as Animation;
    Object.defineProperty(document, 'getAnimations', {
      configurable: true,
      value: () => (active ? [animation] : []),
    });

    try {
      const frames = installFrameQueue();
      const renderer = createTestRenderer({ maxDevicePixelRatio: 1 });
      renderer.mount();
      frames.flush(16);
      gl.clear.mockClear();

      const start = new Event('transitionrun', { bubbles: true });
      Object.defineProperty(start, 'propertyName', { value: 'transform' });
      header.dispatchEvent(start);

      for (let step = 1; step <= 3; step += 1) {
        headerTop = 40 - step * 10;
        frames.flush(16 + step * 16);
      }
      active = false;
      frames.flush(96);
      expect(gl.clear.mock.calls.length).toBeGreaterThanOrEqual(3);
      expect(frames.size()).toBe(0);
    } finally {
      Reflect.deleteProperty(document, 'getAnimations');
    }
  });

  it('skips per-frame edge frames for pure child transforms but keeps surface and occluder motion', () => {
    const card = document.createElement('div');
    card.className = 'ui-card';
    const puck = document.createElement('span');
    card.append(puck);
    const fixedBar = document.createElement('header');
    fixedBar.style.position = 'fixed';
    const marker = document.createElement('div');
    marker.setAttribute('data-neoverse-glass-occluder', '');
    document.body.append(card, fixedBar, marker);

    const makeAnimation = (target: Element, props: Record<string, string>[]) =>
      ({
        playState: 'running',
        pending: false,
        effect: {
          pseudoElement: null,
          target,
          getKeyframes: () => props,
          getComputedTiming: () => ({ iterations: 1 }),
        },
      }) as unknown as Animation;

    const context = {
      glassSelector: '.ui-card',
      occluderSelector: '[data-neoverse-glass-occluder]',
      getStyle: (el: Element) => getComputedStyle(el),
      isInTopLayer: () => false,
    };

    expect(needsEdgeFrame(makeAnimation(puck, [{ transform: 'translateX(10px)' }]), context)).toBe(
      false,
    );
    expect(needsEdgeFrame(makeAnimation(card, [{ transform: 'scale(0.98)' }]), context)).toBe(true);
    expect(
      needsEdgeFrame(makeAnimation(fixedBar, [{ transform: 'translateY(-4px)' }]), context),
    ).toBe(true);
    expect(needsEdgeFrame(makeAnimation(marker, [{ translate: '4px 0' }]), context)).toBe(true);
    expect(
      needsEdgeFrame(
        makeAnimation(puck, [{ transform: 'translateX(10px)', width: '20px' }]),
        context,
      ),
    ).toBe(true);
  });
});
