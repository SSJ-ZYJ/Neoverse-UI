import { describe, expect, it, vi } from 'vitest';
import { createFakeGl, installCanvasContext } from '../fake-webgl.test-support';
import {
  createTestRenderer,
  flushMutations,
  installFrameQueue,
  installReducedTransparencyMedia,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

describe('Glass renderer suspension and frame throttling', () => {
  registerGlassRendererSuiteHooks();

  it('deduplicates scheduled frames when input leaves the scene unchanged', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const glass = document.createElement('article');
    glass.className = 'material-glass-subtle';
    setRect(glass, {});
    document.body.append(glass);
    const frames: Array<(time: number) => void> = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback as (time: number) => void);
      return frames.length;
    });
    const renderer = createTestRenderer();
    renderer.mount();
    gl.drawArrays.mockClear();

    window.dispatchEvent(new Event('scroll'));
    frames.shift()?.(0);
    expect(gl.drawArrays).not.toHaveBeenCalled();

    for (let index = 0; index < 2; index += 1) {
      glass.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'a' }));
      frames.shift()?.(0);
    }
    expect(gl.drawArrays).not.toHaveBeenCalled();
  });

  it('keeps a scroll repaint the frame cap deferred instead of dropping it', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const glass = document.createElement('article');
    glass.className = 'material-glass-subtle';
    setRect(glass, { left: 20, top: 200 });
    document.body.append(glass);
    const frames: Array<(time: number) => void> = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback as (time: number) => void);
      return frames.length;
    });
    const renderer = createTestRenderer();
    renderer.mount();
    frames.length = 0;
    gl.drawArrays.mockClear();
    setRect(glass, { left: 20, top: 196 });

    window.dispatchEvent(new Event('scroll'));
    frames.shift()?.(1000);
    expect(gl.drawArrays).toHaveBeenCalled();

    // The last scroll event of a gesture can land inside the 16 ms cap window.
    // Defer that frame, never discard it: a discarded request leaves the fixed
    // canvas painting the previous offset, so the rim stays misaligned.
    gl.uniform4f.mockClear();
    setRect(glass, { left: 20, top: 120 });
    window.dispatchEvent(new Event('scroll'));
    frames.shift()?.(1008);
    expect(frames, 'a capped scroll frame stays scheduled').not.toHaveLength(0);

    frames.shift()?.(1024);
    expect(gl.uniform4f).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'u_rect' }),
      20,
      120,
      240,
      120,
    );
    expect(frames, 'a resting scene stops reserving frames').toHaveLength(0);
  });

  it('does not repaint or schedule frames when an unrelated container without glass scrolls', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const glass = document.createElement('article');
    glass.className = 'material-glass-subtle';
    setRect(glass, { left: 20, top: 200 });
    document.body.append(glass);

    const plainContainer = document.createElement('div');
    plainContainer.className = 'plain-scroll-container';
    const child = document.createElement('p');
    child.textContent = 'content';
    plainContainer.append(child);
    document.body.append(plainContainer);

    const frames: Array<(time: number) => void> = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback as (time: number) => void);
      return frames.length;
    });

    const renderer = createTestRenderer();
    renderer.mount();
    frames.length = 0;
    gl.drawArrays.mockClear();

    plainContainer.dispatchEvent(new Event('scroll'));
    expect(frames).toHaveLength(0);
    expect(gl.drawArrays).not.toHaveBeenCalled();

    // When the container contains a glass surface, scrolling it must repaint.
    plainContainer.append(glass);
    plainContainer.dispatchEvent(new Event('scroll'));
    expect(frames).not.toHaveLength(0);
  });

  it('does not repaint when content scrolls inside a Glass surface without Glass children', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const panel = document.createElement('article');
    panel.className = 'material-glass-elevated';
    const scroller = document.createElement('div');
    scroller.className = 'nested-content-scroller';
    const child = document.createElement('p');
    child.textContent = 'plain sidebar content';
    scroller.append(child);
    panel.append(scroller);
    document.body.append(panel);
    setRect(panel, { left: 20, top: 80 });

    const frames: Array<(time: number) => void> = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback as (time: number) => void);
      return frames.length;
    });

    const renderer = createTestRenderer();
    renderer.mount();
    frames.length = 0;
    gl.drawArrays.mockClear();

    // The panel perimeter cannot move with its own content scrollport.
    scroller.dispatchEvent(new Event('scroll'));
    expect(frames).toHaveLength(0);
    expect(gl.drawArrays).not.toHaveBeenCalled();

    // A scroll owned by the Glass surface itself still reaches the canvas.
    panel.dispatchEvent(new Event('scroll'));
    expect(frames).not.toHaveLength(0);
  });

  it('caps repaints on high-refresh displays instead of rendering every RAF', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const glass = document.createElement('article');
    glass.className = 'material-glass-subtle';
    setRect(glass, {});
    document.body.append(glass);
    const frames: Array<(time: number) => void> = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback as (time: number) => void);
      return frames.length;
    });
    const renderer = createTestRenderer();
    renderer.mount();
    gl.clear.mockClear();

    let timestamp = 1000;
    for (let index = 0; index < 20; index += 1) {
      setRect(glass, { top: 190 - index * 4 });
      window.dispatchEvent(new Event('scroll'));
      frames.shift()?.(timestamp);
      timestamp += 3;
    }

    // 20 frames at ~333 Hz should produce at most a handful of 60 Hz repaints.
    expect(gl.clear.mock.calls.length).toBeGreaterThan(0);
    expect(gl.clear.mock.calls.length).toBeLessThanOrEqual(5);
  });

  it('leaves selection indicator motion to CSS instead of repainting the scene', async () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const dock = document.createElement('nav');
    dock.className = 'material-glass-elevated';
    const shared = document.createElement('span');
    shared.className = 'ui-control-surface__indicator';
    const marker = document.createElement('span');
    marker.className = 'ui-navigation-item__indicator';
    dock.append(shared, marker);
    document.body.append(dock);
    setRect(dock, {});
    const frames = installFrameQueue();
    const renderer = createTestRenderer();
    renderer.mount();
    gl.drawArrays.mockClear();

    for (const indicator of [shared, marker]) {
      const flight = new Event('transitionrun', { bubbles: true });
      Object.defineProperty(flight, 'propertyName', { value: 'transform' });
      indicator.dispatchEvent(flight);
      indicator.setAttribute('style', 'transform: translate(50px, 0px)');
    }
    await flushMutations();
    frames.flush(16);
    expect(frames.size()).toBe(0);
    expect(gl.drawArrays).not.toHaveBeenCalled();

    // The surface itself stays on the tracked animation path.
    const surfaceFlight = new Event('transitionrun', { bubbles: true });
    Object.defineProperty(surfaceFlight, 'propertyName', { value: 'transform' });
    dock.dispatchEvent(surfaceFlight);
    expect(frames.size()).toBe(1);
  });

  it('skips hidden capture frames and draws the new geometry on release', async () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const glass = document.createElement('article');
    glass.className = 'material-glass-elevated';
    setRect(glass, { left: 20 });
    document.body.append(glass);
    const frames = installFrameQueue();
    const renderer = createTestRenderer();
    renderer.mount();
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
    const rect = expect.objectContaining({ name: 'u_rect' });
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 200, 0, 240, 120);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it('suspend clears the painted frame and resume repaints the settled scene once', async () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const glass = document.createElement('article');
    glass.className = 'material-glass-elevated';
    setRect(glass, { left: 20 });
    document.body.append(glass);
    const frames = installFrameQueue();
    // happy-dom has no elementsFromPoint; the renderer treats its absence as
    // "no occluders", so install a counting probe for this contract.
    const hitTest = vi.fn((): Element[] => []);
    Object.defineProperty(document, 'elementsFromPoint', { configurable: true, value: hitTest });
    const renderer = createTestRenderer();
    renderer.mount();
    gl.drawArrays.mockClear();
    gl.clear.mockClear();
    hitTest.mockClear();

    renderer.suspend();
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).not.toHaveBeenCalled();
    expect(hitTest).not.toHaveBeenCalled();

    setRect(glass, { left: 300 });
    glass.setAttribute('data-theme', 'dark');
    window.dispatchEvent(new Event('scroll'));
    await flushMutations();
    frames.flush(16);
    expect(frames.size()).toBe(0);
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).not.toHaveBeenCalled();
    expect(hitTest).not.toHaveBeenCalled();

    renderer.resume();
    expect(gl.clear).toHaveBeenCalledTimes(2);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(hitTest).toHaveBeenCalled();
    expect(gl.uniform4f).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'u_rect' }),
      300,
      0,
      240,
      120,
    );
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it('suspend({ exclude }) omits transitioning containers while keeping stationary surfaces painted', async () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const routeContainer = document.createElement('div');
    const slidingCard = document.createElement('article');
    slidingCard.className = 'material-glass-elevated';
    setRect(slidingCard, { left: 40, top: 80, width: 320, height: 180 });
    routeContainer.append(slidingCard);
    const stationaryDock = document.createElement('nav');
    stationaryDock.className = 'material-glass-elevated';
    setRect(stationaryDock, { left: 120, top: 760, width: 280, height: 48 });
    document.body.append(routeContainer, stationaryDock);
    const frames = installFrameQueue();
    const hitTest = vi.fn((): Element[] => []);
    Object.defineProperty(document, 'elementsFromPoint', { configurable: true, value: hitTest });

    const renderer = createTestRenderer();
    renderer.mount();
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    gl.drawArrays.mockClear();
    gl.clear.mockClear();
    gl.uniform4f.mockClear();
    hitTest.mockClear();

    renderer.suspend({ exclude: routeContainer });
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform4f).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'u_rect' }),
      120,
      760,
      280,
      48,
    );
    expect(gl.uniform4f).not.toHaveBeenCalledWith(
      expect.objectContaining({ name: 'u_rect' }),
      40,
      80,
      320,
      180,
    );

    const probesAfterSuspend = hitTest.mock.calls.length;
    setRect(slidingCard, { left: 500, top: 80, width: 320, height: 180 });
    window.dispatchEvent(new Event('scroll'));
    await flushMutations();
    frames.flush(16);
    expect(frames.size()).toBe(0);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(hitTest).toHaveBeenCalledTimes(probesAfterSuspend);

    // A viewport resize moves the retained Dock while the route still slides.
    // Clear its old rim without putting the sliding card back on the canvas.
    gl.clear.mockClear();
    gl.uniform4f.mockClear();
    setRect(stationaryDock, { left: 90, top: 710, width: 240, height: 48 });
    window.dispatchEvent(new Event('resize'));
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    expect(gl.uniform4f).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'u_rect' }),
      90,
      710,
      240,
      48,
    );

    gl.uniform4f.mockClear();
    renderer.resume();
    expect(gl.drawArrays).toHaveBeenCalledTimes(4);
    expect(gl.uniform4f).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'u_rect' }),
      500,
      80,
      320,
      180,
    );
    Reflect.deleteProperty(document, 'elementsFromPoint');
  });

  it('a returning header can regain its edge while the captured page remains omitted', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const header = document.createElement('header');
    const page = document.createElement('main');
    header.className = 'material-glass-elevated';
    page.className = 'material-glass-elevated';
    setRect(header, { left: 40, width: 180, height: 50 });
    setRect(page, { top: 140, width: 360 });
    document.body.append(header, page);
    const renderer = createTestRenderer();
    renderer.mount();
    renderer.suspend();
    gl.drawArrays.mockClear();
    gl.uniform4f.mockClear();
    setRect(header, { left: 0, width: 360, height: 50 });
    renderer.suspend({ exclude: page });
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform4f).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'u_rect' }),
      0,
      0,
      360,
      50,
    );

    gl.clear.mockClear();
    renderer.suspend({ exclude: null });
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    renderer.resume();
    expect(gl.drawArrays).toHaveBeenCalledTimes(3);
  });

  it('suspend({ exclude }) keeps the canvas mounted when every surface is excluded', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const routeContainer = document.createElement('div');
    const slidingCard = document.createElement('article');
    slidingCard.className = 'material-glass-elevated';
    setRect(slidingCard, { left: 30, top: 40 });
    routeContainer.append(slidingCard);
    document.body.append(routeContainer);

    const renderer = createTestRenderer();
    renderer.mount();
    const canvas = document.querySelector('[data-neoverse-glass-renderer-canvas]');
    expect(canvas).not.toBeNull();
    gl.drawArrays.mockClear();
    gl.clear.mockClear();

    renderer.suspend({ exclude: routeContainer });
    expect(document.querySelector('[data-neoverse-glass-renderer-canvas]')).toBe(canvas);
    expect(document.documentElement.getAttribute('data-neoverse-glass-renderer')).toBe('webgl');
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(gl.drawArrays).not.toHaveBeenCalled();

    setRect(slidingCard, { left: 260, top: 40 });
    renderer.resume();
    expect(document.querySelector('[data-neoverse-glass-renderer-canvas]')).toBe(canvas);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform4f).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'u_rect' }),
      260,
      40,
      240,
      120,
    );
  });

  it('suspend before mount defers the first paint until resume', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const glass = document.createElement('article');
    glass.className = 'material-glass-subtle';
    setRect(glass, {});
    document.body.append(glass);
    const renderer = createTestRenderer();
    renderer.suspend();
    renderer.mount();
    expect(document.querySelectorAll('[data-neoverse-glass-renderer-canvas]')).toHaveLength(1);
    expect(gl.drawArrays).not.toHaveBeenCalled();
    renderer.resume();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it('explicit refresh still repaints while suspended', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const glass = document.createElement('article');
    glass.className = 'material-glass-subtle';
    setRect(glass, {});
    document.body.append(glass);
    const renderer = createTestRenderer();
    renderer.mount();
    renderer.suspend();
    gl.drawArrays.mockClear();
    setRect(glass, { left: 90 });
    renderer.refresh();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    renderer.resume();
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
  });

  it('resume without suspension and repeated suspend stay idempotent', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const glass = document.createElement('article');
    glass.className = 'material-glass-subtle';
    setRect(glass, {});
    document.body.append(glass);
    const renderer = createTestRenderer();
    renderer.mount();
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
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const glass = document.createElement('article');
    glass.className = 'material-glass-subtle';
    setRect(glass, {});
    document.body.append(glass);
    const frames = installFrameQueue();
    const renderer = createTestRenderer();
    renderer.mount();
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
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const glass = document.createElement('article');
    glass.className = 'material-glass-subtle';
    setRect(glass, {});
    document.body.append(glass);
    const transparency = installReducedTransparencyMedia(false);
    const renderer = createTestRenderer();
    renderer.mount();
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

  it('refresh while suspended with exclude keeps excluded subtrees unpainted', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const routeContainer = document.createElement('div');
    const slidingCard = document.createElement('article');
    slidingCard.className = 'material-glass-elevated';
    setRect(slidingCard, { left: 40, top: 80, width: 320, height: 180 });
    routeContainer.append(slidingCard);
    const stationaryDock = document.createElement('nav');
    stationaryDock.className = 'material-glass-elevated';
    setRect(stationaryDock, { left: 120, top: 760, width: 280, height: 48 });
    document.body.append(routeContainer, stationaryDock);

    const renderer = createTestRenderer();
    renderer.mount();
    renderer.suspend({ exclude: routeContainer });
    gl.drawArrays.mockClear();
    gl.uniform4f.mockClear();

    setRect(slidingCard, { left: 280, top: 80, width: 320, height: 180 });
    renderer.refresh();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform4f).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'u_rect' }),
      120,
      760,
      280,
      48,
    );
    expect(gl.uniform4f).not.toHaveBeenCalledWith(
      expect.objectContaining({ name: 'u_rect' }),
      280,
      80,
      320,
      180,
    );
  });

  it('suspend({ exclude }) before mount paints only stationary surfaces until resume', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const routeContainer = document.createElement('div');
    const slidingCard = document.createElement('article');
    slidingCard.className = 'material-glass-subtle';
    setRect(slidingCard, { left: 40, top: 80, width: 320, height: 180 });
    routeContainer.append(slidingCard);
    const stationaryDock = document.createElement('nav');
    stationaryDock.className = 'material-glass-subtle';
    setRect(stationaryDock, { left: 120, top: 760, width: 280, height: 48 });
    document.body.append(routeContainer, stationaryDock);

    const renderer = createTestRenderer();
    renderer.suspend({ exclude: routeContainer });
    renderer.mount();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform4f).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'u_rect' }),
      120,
      760,
      280,
      48,
    );

    gl.drawArrays.mockClear();
    renderer.resume();
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
  });

  it('ignores motion events dispatched while suspended', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const glass = document.createElement('article');
    glass.className = 'material-glass-subtle';
    setRect(glass, {});
    document.body.append(glass);
    const frames = installFrameQueue();

    const renderer = createTestRenderer();
    renderer.mount();
    renderer.suspend();
    gl.drawArrays.mockClear();

    const event = new Event('transitionstart', { bubbles: true });
    Object.defineProperty(event, 'propertyName', { value: 'transform' });
    glass.dispatchEvent(event);
    expect(frames.size()).toBe(0);
    frames.flush(16);
    expect(gl.drawArrays).not.toHaveBeenCalled();
  });

  it('resume schedules follow-up realignment frames when an ancestor edge motion is still active', () => {
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const routeContainer = document.createElement('div');
    const slidingCard = document.createElement('article');
    slidingCard.className = 'material-glass-elevated';
    setRect(slidingCard, { left: -80, top: 80, width: 320, height: 180 });
    routeContainer.append(slidingCard);
    document.body.append(routeContainer);
    const frames = installFrameQueue();
    let playing = true;
    const mockAnimation = {
      get playState() {
        return playing ? 'running' : 'finished';
      },
      pending: false,
      effect: {
        target: routeContainer,
        getKeyframes: () => [
          { transform: 'translate3d(-100%, 0, 0)' },
          { transform: 'translate3d(0, 0, 0)' },
        ],
      },
    } as unknown as Animation;
    Object.defineProperty(document, 'getAnimations', {
      configurable: true,
      value: () => (playing ? [mockAnimation] : []),
    });

    try {
      const renderer = createTestRenderer();
      renderer.mount();
      playing = false;
      renderer.suspend({ exclude: routeContainer });

      playing = true;
      gl.uniform4f.mockClear();
      renderer.resume();
      expect(gl.uniform4f).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'u_rect' }),
        -80,
        80,
        320,
        180,
      );
      expect(frames.size()).toBe(1);

      setRect(slidingCard, { left: 0, top: 80, width: 320, height: 180 });
      playing = false;
      gl.uniform4f.mockClear();
      frames.flush(16);
      expect(gl.uniform4f).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'u_rect' }),
        0,
        80,
        320,
        180,
      );
      expect(frames.size()).toBe(0);
    } finally {
      Reflect.deleteProperty(document, 'getAnimations');
    }
  });
});
