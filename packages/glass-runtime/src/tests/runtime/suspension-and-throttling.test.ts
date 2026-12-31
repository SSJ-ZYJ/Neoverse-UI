import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createFakeGl, installCanvasContext } from '../fake-webgl.test-support';
import {
  addBox,
  addGlass,
  createTestRenderer,
  flushMutations,
  glassCanvas,
  installReducedTransparencyMedia,
  installResizeObserver,
  mockAnimation,
  mockDocumentMethod,
  mountScene,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

const cardBox = { left: 40, top: 80, width: 320, height: 180 };
const dockBox = { left: 120, top: 760, width: 280, height: 48 };
const elevated = 'material-glass-elevated';
const rect = { name: 'u_rect' };

function addRoute(left = cardBox.left, tier = elevated) {
  const route = document.createElement('div');
  const card = addBox('article', { ...cardBox, left }, tier, route);
  document.body.append(route);
  return { route, card };
}

describe('Glass renderer suspension and frame throttling', () => {
  registerGlassRendererSuiteHooks();

  it('deduplicates scheduled frames when input leaves the scene unchanged', () => {
    const glass = addGlass();
    const { gl, frames } = mountScene();
    gl.drawArrays.mockClear();
    window.dispatchEvent(new Event('scroll'));
    frames.flush(0);
    for (let index = 0; index < 2; index += 1) {
      glass.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'a' }));
      frames.flush(0);
    }
    expect(gl.drawArrays).not.toHaveBeenCalled();
  });

  it('updates the rim on the next scroll frame even with a pending viewport resize', () => {
    const glass = addGlass({ left: 20, top: 200 });
    const { gl, frames } = mountScene();
    gl.drawArrays.mockClear();
    setRect(glass, { left: 20, top: 196 });
    window.dispatchEvent(new Event('scroll'));
    frames.flush(1000);
    expect(gl.drawArrays).toHaveBeenCalled();

    window.dispatchEvent(new Event('resize'));
    setRect(glass, { left: 20, top: 120 });
    window.dispatchEvent(new Event('scroll'));
    frames.flush(1008);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 20, 120, 240, 120);
    expect(frames.size()).toBe(0);
  });

  it.each(['unrelated', 'nested'])(
    'ignores a plain %s scrollport but tracks Glass scrolling',
    (kind) => {
      const glass = addGlass({ left: 20, top: 80 });
      const scroller = document.createElement('div');
      scroller.textContent = 'plain content';
      const parent = kind === 'nested' ? glass : document.body;
      parent.append(scroller);
      const { gl, frames } = mountScene();
      gl.drawArrays.mockClear();
      scroller.dispatchEvent(new Event('scroll'));
      expect(frames.size()).toBe(0);
      expect(gl.drawArrays).not.toHaveBeenCalled();

      if (kind === 'unrelated') scroller.append(glass);
      (kind === 'nested' ? glass : scroller).dispatchEvent(new Event('scroll'));
      expect(frames.size()).toBe(1);
    },
  );

  it.each(['capture', 'suspend', 'cancel', 'destroy', 'hidden', 'reduce', 'lost'])(
    'cancels the pending document settle at %s without resuming a route or remounting',
    (action) => {
      const { route, card } = addRoute();
      addGlass({ ...dockBox, top: 380 });
      const media = installReducedTransparencyMedia();
      const { gl, renderer, frames } = mountScene();
      const canvas = glassCanvas();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      onTestFinished(() => {
        vi.useRealTimers();
      });
      document.dispatchEvent(new Event('scroll'));
      frames.flush(32);
      gl.uniform4f.mockClear();
      if (action === 'destroy') renderer.destroy();
      else if (action === 'hidden') {
        vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
        document.dispatchEvent(new Event('visibilitychange'));
      } else if (action === 'reduce') media.setReduced(true);
      else if (action === 'lost') canvas.dispatchEvent(new Event('webglcontextlost'));
      else if (action === 'suspend') renderer.suspend();
      else {
        renderer.suspend({ exclude: route });
        expect(gl.uniform4f).toHaveBeenCalledWith(rect, 120, 380, 280, 48);
        expect(gl.uniform4f).not.toHaveBeenCalledWith(rect, 40, 80, 320, 180);
        if (action === 'cancel') {
          setRect(card, { ...cardBox, top: 21 });
          renderer.resume();
          expect(gl.uniform4f).toHaveBeenCalledWith(rect, 40, 21, 320, 180);
        }
      }
      gl.clear.mockClear();
      vi.advanceTimersByTime(500);
      expect(frames.size()).toBe(0);
      expect(gl.clear).not.toHaveBeenCalled();
      expect(gl.createProgram).toHaveBeenCalledTimes(1);
      if (action === 'destroy' || action === 'reduce') expect(canvas.isConnected).toBe(false);
    },
  );

  it.each(['anchored', 'unsupported', 'oversized', 'sticky'])(
    'tracks control rims during column scrolling (%s)',
    (mode) => {
      addGlass({ left: 500, top: 40 });
      const { gl, frames, renderer } = mountScene();
      const copy = vi.fn();
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
        this: HTMLCanvasElement,
        kind,
      ) {
        return kind === '2d' ? ({ canvas: this, drawImage: copy } as never) : (gl as never);
      });
      const css = window.CSS;
      vi.spyOn(window, 'CSS', 'get').mockReturnValue(css);
      vi.spyOn(css, 'supports').mockImplementation(
        (property) => property !== 'position-anchor' || mode !== 'unsupported',
      );
      const port = addBox('aside', { left: 10, top: 60, width: 240, height: 150 });
      port.style.cssText = 'position:relative;overflow:auto;clip-path:inset(0px)';
      port.dataset.neoverseGlassOcclusion = 'surfaces';
      vi.spyOn(port, 'scrollHeight', 'get').mockReturnValue(1000);
      vi.spyOn(port, 'clientHeight', 'get').mockReturnValue(150);
      const start = mode === 'oversized' ? 65 : 600;
      const first = addGlass({ left: 20, top: start, width: 140, height: 32 }, port);
      if (mode === 'sticky') first.style.position = 'sticky';
      const last = addGlass({ left: 20, top: 850, width: 140, height: 32 }, port);
      gl.uniform4f.mockClear();
      renderer.refresh();
      expect(port.querySelector('[data-neoverse-glass-projection]') !== null).toBe(
        mode !== 'unsupported',
      );
      if (mode === 'anchored') {
        // Even the control below the viewport must have a painted rim.
        expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 20, 250, 140, 32);
        expect(copy).toHaveBeenCalledOnce();
      }
      copy.mockClear();
      gl.drawArrays.mockClear();
      gl.uniform4f.mockClear();
      setRect(first, { left: 20, top: start - 750, width: 140, height: 32 });
      setRect(last, { left: 20, top: 100, width: 140, height: 32 });
      port.dispatchEvent(new Event('scroll'));
      frames.flush(16);
      if (mode !== 'anchored') {
        expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 20, 100, 140, 32);
        expect(copy).toHaveBeenCalledOnce();
        return;
      }
      expect(copy).not.toHaveBeenCalled();
      expect(gl.drawArrays).not.toHaveBeenCalled();

      addGlass({ left: 100, top: 92, width: 80, height: 60 });
      renderer.refresh();
      copy.mockClear();
      setRect(last, { left: 20, top: 120, width: 140, height: 32 });
      port.dispatchEvent(new Event('scroll'));
      frames.flush(32);
      expect(copy).toHaveBeenCalledOnce();
    },
  );

  it('caps viewport resize repaints on high-refresh displays', () => {
    const glass = addGlass();
    const { gl, frames } = mountScene();
    gl.clear.mockClear();
    for (let index = 0; index < 20; index += 1) {
      setRect(glass, { top: 190 - index * 4 });
      window.dispatchEvent(new Event('resize'));
      frames.flush(1000 + index * 3);
    }
    // 20 frames at ~333 Hz should produce at most a handful of 60 Hz repaints.
    expect(gl.clear.mock.calls.length).toBeGreaterThan(0);
    expect(gl.clear.mock.calls.length).toBeLessThanOrEqual(5);
  });

  it('leaves selection indicator motion to CSS instead of repainting the scene', async () => {
    const dock = addBox('nav', {}, elevated);
    const indicators = ['ui-control-surface__indicator', 'ui-navigation-item__indicator'].map(
      (name) => {
        const indicator = document.createElement('span');
        indicator.className = name;
        dock.append(indicator);
        return indicator;
      },
    );
    const { gl, frames } = mountScene();
    gl.drawArrays.mockClear();
    const startFlight = (target: HTMLElement) => {
      const event = new Event('transitionrun', { bubbles: true });
      target.dispatchEvent(Object.assign(event, { propertyName: 'transform' }));
    };
    for (const indicator of indicators) {
      startFlight(indicator);
      indicator.style.transform = 'translate(50px, 0px)';
    }
    await flushMutations();
    frames.flush(16);
    expect(frames.size()).toBe(0);
    expect(gl.drawArrays).not.toHaveBeenCalled();
    startFlight(dock);
    expect(frames.size()).toBe(1);
  });

  it('skips hidden capture frames and draws the new geometry on release', async () => {
    const glass = addBox('article', { left: 20 }, elevated);
    const { gl, frames } = mountScene();
    gl.drawArrays.mockClear();
    window.dispatchEvent(new Event('scroll'));
    document.documentElement.setAttribute('data-neoverse-theme-view-transitioning', '');
    try {
      setRect(glass, { left: 200 });
      await flushMutations();
      frames.flush(16);
      expect(gl.drawArrays).not.toHaveBeenCalled();
    } finally {
      document.documentElement.removeAttribute('data-neoverse-theme-view-transitioning');
    }
    await flushMutations();
    frames.flush(32);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 200, 0, 240, 120);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it('clears once, ignores motion, scroll and mutations, then repaints the settled scene on resume', async () => {
    const glass = addBox('article', { left: 20 }, elevated);
    const hitTest = vi.fn((): Element[] => []);
    mockDocumentMethod('elementsFromPoint', hitTest);
    const { gl, frames, renderer } = mountScene();
    gl.drawArrays.mockClear();
    gl.clear.mockClear();
    hitTest.mockClear();
    renderer.suspend();
    expect(gl.clear).toHaveBeenCalledTimes(1);

    const event = new Event('transitionstart', { bubbles: true });
    glass.dispatchEvent(Object.assign(event, { propertyName: 'transform' }));
    setRect(glass, { left: 300 });
    glass.setAttribute('data-theme', 'dark');
    window.dispatchEvent(new Event('scroll'));
    await flushMutations();
    expect(frames.size()).toBe(0);
    frames.flush(16);
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).not.toHaveBeenCalled();
    expect(hitTest).not.toHaveBeenCalled();

    renderer.resume();
    expect(gl.clear).toHaveBeenCalledTimes(2);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(hitTest).toHaveBeenCalled();
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 300, 0, 240, 120);
  });

  it('keeps the stationary dock aligned while excluding a sliding route', async () => {
    const { route, card } = addRoute();
    const dock = addBox('nav', dockBox, elevated);
    const hitTest = vi.fn((): Element[] => []);
    mockDocumentMethod('elementsFromPoint', hitTest);
    const { gl, frames, renderer } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    gl.drawArrays.mockClear();
    gl.clear.mockClear();
    gl.uniform4f.mockClear();
    renderer.suspend({ exclude: route });
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 120, 760, 280, 48);
    expect(gl.uniform4f).not.toHaveBeenCalledWith(rect, 40, 80, 320, 180);

    hitTest.mockClear();
    setRect(card, { ...cardBox, left: 500 });
    window.dispatchEvent(new Event('scroll'));
    await flushMutations();
    frames.flush(16);
    expect(frames.size()).toBe(0);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(hitTest).not.toHaveBeenCalled();

    gl.clear.mockClear();
    setRect(dock, { left: 90, top: 710, width: 240, height: 48 });
    window.dispatchEvent(new Event('resize'));
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 90, 710, 240, 48);

    gl.uniform4f.mockClear();
    renderer.resume();
    expect(gl.drawArrays).toHaveBeenCalledTimes(4);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 500, 80, 320, 180);
  });

  it('a returning header can regain its edge while the captured page remains omitted', () => {
    const header = addBox('header', { left: 40, width: 180, height: 50 }, elevated);
    const page = addBox('main', { top: 140, width: 360 }, elevated);
    const { gl, renderer } = mountScene();
    renderer.suspend();
    gl.drawArrays.mockClear();
    setRect(header, { left: 0, width: 360, height: 50 });
    renderer.suspend({ exclude: page });
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 0, 0, 360, 50);

    gl.clear.mockClear();
    renderer.suspend({ exclude: null });
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    renderer.resume();
    expect(gl.drawArrays).toHaveBeenCalledTimes(3);
  });

  it('keeps the canvas mounted when every surface is excluded', () => {
    const { route, card } = addRoute();
    const { gl, renderer } = mountScene();
    const canvas = glassCanvas();
    gl.drawArrays.mockClear();
    gl.clear.mockClear();
    renderer.suspend({ exclude: route });
    expect(glassCanvas()).toBe(canvas);
    expect(document.documentElement.getAttribute('data-neoverse-glass-renderer')).toBe('webgl');
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).not.toHaveBeenCalled();

    setRect(card, { left: 260, top: 40 });
    renderer.resume();
    expect(glassCanvas()).toBe(canvas);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 260, 40, 240, 120);
  });

  it.each(['all', 'route'])('suspends %s before mount until resume', (scope) => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const { route } = addRoute(40, 'material-glass-subtle');
    const renderer = createTestRenderer();
    if (scope === 'route') {
      addBox('nav', dockBox, 'material-glass-subtle');
      renderer.suspend({ exclude: route });
    } else {
      renderer.suspend();
    }
    renderer.mount();
    expect(document.querySelectorAll('[data-neoverse-glass-renderer-canvas]')).toHaveLength(1);
    expect(gl.drawArrays).toHaveBeenCalledTimes(scope === 'route' ? 1 : 0);
    if (scope === 'route') expect(gl.uniform4f).toHaveBeenCalledWith(rect, 120, 760, 280, 48);
    gl.drawArrays.mockClear();
    renderer.resume();
    expect(gl.drawArrays).toHaveBeenCalledTimes(scope === 'route' ? 2 : 1);
  });

  it('keeps a fully suspended canvas clear through forced refresh, resize and scroll', () => {
    const { resize } = installResizeObserver();
    const glass = addGlass();
    const hitTest = vi.fn((): Element[] => []);
    mockDocumentMethod('elementsFromPoint', hitTest);
    const { gl, renderer, frames } = mountScene();
    gl.drawArrays.mockClear();
    gl.clear.mockClear();
    hitTest.mockClear();
    renderer.suspend();
    setRect(glass, { left: 90 });
    renderer.refresh();
    resize(glass);
    renderer.refresh(false);
    window.dispatchEvent(new Event('scroll'));
    renderer.refresh(true);
    window.dispatchEvent(new Event('resize'));
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).not.toHaveBeenCalled();
    expect(hitTest).not.toHaveBeenCalled();
    expect(frames.size()).toBe(0);
    setRect(glass, { left: 160 });
    renderer.resume();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 160, 0, 240, 120);
  });

  it('starts only the retained surfaces when Glass appears during a full suspension', () => {
    const { gl, renderer } = mountScene();
    renderer.suspend();
    const { route } = addRoute();
    addBox('nav', dockBox, elevated);
    renderer.refresh(true);
    expect(gl.createProgram).not.toHaveBeenCalled();
    renderer.suspend({ exclude: route });
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 120, 760, 280, 48);
    renderer.resume();
    expect(gl.drawArrays).toHaveBeenCalledTimes(3);
  });

  it('refresh while suspended with exclude keeps excluded subtrees unpainted', () => {
    const { route, card } = addRoute();
    addBox('nav', dockBox, elevated);
    const { gl, renderer } = mountScene();
    renderer.suspend({ exclude: route });
    gl.drawArrays.mockClear();
    gl.uniform4f.mockClear();
    setRect(card, { ...cardBox, left: 280 });
    renderer.refresh();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 120, 760, 280, 48);
    expect(gl.uniform4f).not.toHaveBeenCalledWith(rect, 280, 80, 320, 180);
  });

  it('resume without suspension and repeated suspend stay idempotent', () => {
    addGlass();
    const { gl, renderer } = mountScene();
    gl.drawArrays.mockClear();
    renderer.resume();
    expect(gl.drawArrays).not.toHaveBeenCalled();
    renderer.suspend();
    renderer.suspend();
    renderer.resume();
    renderer.resume();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it('suspend withdraws a scheduled frame and destroy clears the suspension', () => {
    addGlass();
    const { gl, frames, renderer } = mountScene();
    window.dispatchEvent(new Event('scroll'));
    expect(frames.size()).toBe(1);
    renderer.suspend();
    expect(frames.size()).toBe(0);
    gl.drawArrays.mockClear();
    frames.flush(16);
    expect(gl.drawArrays).not.toHaveBeenCalled();
    renderer.destroy();
    renderer.mount();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it('reduced transparency releases the canvas even while suspended', () => {
    addGlass();
    const transparency = installReducedTransparencyMedia();
    const { gl, renderer } = mountScene();
    renderer.suspend();
    gl.drawArrays.mockClear();
    transparency.setReduced(true);
    expect(document.querySelector('[data-neoverse-glass-renderer-canvas]')).toBeNull();
    renderer.resume();
    expect(gl.drawArrays).not.toHaveBeenCalled();
    transparency.setReduced(false);
    expect(document.querySelectorAll('[data-neoverse-glass-renderer-canvas]')).toHaveLength(1);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it('resume realigns a still-moving ancestor through the final frame', () => {
    const { route, card } = addRoute(-80);
    let playing = true;
    const animation = mockAnimation(route, [
      { transform: 'translate3d(-100%, 0, 0)' },
      { transform: 'translate3d(0, 0, 0)' },
    ]);
    mockDocumentMethod('getAnimations', () => (playing ? [animation] : []));
    const { gl, frames, renderer } = mountScene();
    playing = false;
    renderer.suspend({ exclude: route });
    playing = true;
    gl.uniform4f.mockClear();
    renderer.resume();
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, -80, 80, 320, 180);
    expect(frames.size()).toBe(1);

    setRect(card, { ...cardBox, left: 0 });
    playing = false;
    frames.flush(16);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 0, 80, 320, 180);
    expect(frames.size()).toBe(0);
  });
});
