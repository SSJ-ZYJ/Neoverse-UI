import { describe, expect, it, onTestFinished, vi } from 'vitest';
import {
  LongTableSampling,
  longTableScrollingAttribute,
} from '../../rendering/long-table-sampling';
import { createFakeGl, installCanvasContext } from '../fake-webgl.test-support';
import {
  addBox,
  addGlass,
  addGlassTable,
  createTestRenderer,
  flushMutations,
  glassCanvas,
  installReducedTransparencyMedia,
  mockAnimation,
  mockDocumentMethod,
  mountScene,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

const rect = { name: 'u_rect' };

describe('Glass renderer surfaces and geometry', () => {
  registerGlassRendererSuiteHooks();

  const addRecords = (height: number, host: HTMLElement = document.body) => {
    const card = addBox('section', { height }, 'ui-card material-role-panel', host);
    const port = addBox('div', { height }, 'ui-table-region', card);
    const table = addBox('table', { height }, 'ui-table', port);
    table.dataset.neoverseGlassNesting = 'inherit';
    return { card, table };
  };

  it('releases only the large card that owns an inherited table backdrop', () => {
    const sampling = new LongTableSampling();
    const height = window.innerHeight * 2;
    const ordinary = addBox('section', { height }, 'ui-card material-role-panel');
    const { card } = addRecords(height, ordinary);
    const short = addRecords(window.innerHeight);
    const local = addRecords(height);
    local.table.dataset.neoverseGlassNesting = 'local';
    const bounded = addRecords(height);
    setRect(bounded.card, { height: window.innerHeight / 2 });
    const header = addRecords(height, addBox('header', {}));
    const fixed = addBox('section', {});
    fixed.style.position = 'fixed';
    const floating = addRecords(height, fixed);
    const overlay = addRecords(height, addBox('div', {}, 'ui-overlay-panel'));
    const frosted = addBox('section', {});
    frosted.dataset.neoverseMaterial = 'frosted';
    const matte = addRecords(height, frosted);
    const write = vi.spyOn(card, 'setAttribute');

    sampling.update(document);
    sampling.update(document);
    expect(write).toHaveBeenCalledTimes(1);
    expect(card.hasAttribute(longTableScrollingAttribute)).toBe(true);
    expect(ordinary.hasAttribute(longTableScrollingAttribute)).toBe(false);
    for (const records of [short, local, bounded, header, floating, overlay, matte]) {
      expect(records.card.hasAttribute(longTableScrollingAttribute)).toBe(false);
    }
    sampling.clear();
    expect(card.hasAttribute(longTableScrollingAttribute)).toBe(false);
  });

  it.each([true, false])(
    'coordinates table sampling and route ownership with WebGL: %s',
    async (webgl) => {
      const { card, table } = addRecords(3000);
      const media = installReducedTransparencyMedia();
      installCanvasContext(webgl ? { webgl2: createFakeGl() } : {});
      const renderer = createTestRenderer();
      renderer.mount();
      await flushMutations();
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      onTestFinished(() => {
        vi.useRealTimers();
      });
      const scrolling = () => card.hasAttribute(longTableScrollingAttribute);
      const move = () => document.dispatchEvent(new Event('scroll'));
      table.parentElement?.dispatchEvent(new Event('scroll'));
      expect(scrolling()).toBe(false);
      move();
      expect(scrolling()).toBe(true);
      vi.advanceTimersByTime(80);
      move();
      vi.advanceTimersByTime(80);
      expect(scrolling()).toBe(true);
      vi.advanceTimersByTime(200);
      expect(scrolling()).toBe(false);
      move();
      card.dataset.neoverseGlassSampling = 'paused';
      renderer.suspend({ exclude: card });
      move();
      expect(scrolling()).toBe(false);
      expect(card.dataset.neoverseGlassSampling).toBe('paused');
      delete card.dataset.neoverseGlassSampling;
      renderer.resume();
      move();
      expect(scrolling()).toBe(true);
      media.setReduced(true);
      move();
      expect(scrolling()).toBe(false);
      media.setReduced(false);
      move();
      expect(scrolling()).toBe(true);
      setRect(table, { height: 150 });
      table.replaceChildren(document.createElement('tbody'));
      await flushMutations();
      expect(scrolling()).toBe(false);
      setRect(table, { height: 4000 });
      table.append(document.createElement('tfoot'));
      await flushMutations();
      expect(scrolling()).toBe(true);
      renderer.destroy();
      expect(scrolling()).toBe(false);
      expect(document.querySelector('[data-neoverse-glass-renderer-canvas]')).toBeNull();
    },
  );

  it('restores replaced and detached records without releasing a route capture', () => {
    const sampling = new LongTableSampling();
    const height = window.innerHeight * 2;
    const { card, table } = addRecords(height);
    sampling.update(document);
    card.dataset.neoverseGlassSampling = 'paused';
    setRect(table, { height: window.innerHeight / 2 });
    const next = addRecords(height);
    sampling.update(document);
    expect(card.hasAttribute(longTableScrollingAttribute)).toBe(false);
    expect(card.dataset.neoverseGlassSampling).toBe('paused');
    expect(next.card.hasAttribute(longTableScrollingAttribute)).toBe(true);
    next.card.remove();
    sampling.update(document);
    expect(next.card.hasAttribute(longTableScrollingAttribute)).toBe(false);
  });

  it.each([
    ['ui-table', 'light'],
    ['ui-table', 'dark'],
    ['prose', 'light'],
    ['prose', 'dark'],
  ])('keeps the %s rim independent of cell borders in %s mode', (kind, theme) => {
    document.documentElement.style.colorScheme = theme;
    const { table, row, first, second } = addGlassTable(kind);
    const opacity = theme === 'dark' ? 0.5 : 0.16;
    table.style.backdropFilter = 'blur(12px)';
    table.style.setProperty('--neoverse-material-edge-refraction-opacity', String(opacity));
    const { gl } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    for (const node of [row, first, second])
      expect(node.getBoundingClientRect).not.toHaveBeenCalled();
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_opacity' }, opacity);
    expect(table.style.backdropFilter).toBe('blur(12px)');
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 20, 30, 200, 40);
  });

  it('draws code and outer quotes without drawing nested quotes or CSS fallback edges', () => {
    const prose = document.createElement('article');
    prose.className = 'neoverse-prose';
    document.body.append(prose);
    const outer = addBox('blockquote', { left: 20, top: 30, width: 200, height: 80 }, '', prose);
    addBox('blockquote', { left: 32, top: 60, width: 165, height: 32 }, '', outer);
    const code = addBox('pre', { left: 20, top: 120, width: 180, height: 60 }, '', prose);
    outer.style.setProperty('--neoverse-glass-tier', 'subtle');
    code.style.setProperty('--neoverse-glass-tier', 'subtle');
    const { gl, renderer } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 20, 30, 200, 80);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 20, 120, 180, 60);
    outer.dataset.neoverseGlassEdgePass = 'css';
    code.dataset.neoverseGlassEdgePass = 'css';
    renderer.refresh();
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
  });

  it('keeps a large captioned table bottom in the shared perimeter draw', () => {
    const box = { left: 20, top: 40, width: 900, height: 320 };
    const region = addBox('div', box);
    region.style.overflow = 'auto';
    const table = addBox('table', box, 'ui-table', region);
    table.style.setProperty('--neoverse-material-edge-refraction-opacity', '0.16');
    setRect(table.createCaption(), { ...box, height: 20 });
    setRect(table.createTBody().insertRow(), { ...box, top: 70, height: 290 });
    const { gl, renderer } = mountScene({ maxDevicePixelRatio: 1 });
    setRect(glassCanvas(), { width: 1000, height: 500 });
    gl.scissor.mockClear();
    renderer.refresh();
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 20, 70, 900, 290);
    expect(gl.scissor).toHaveBeenCalledWith(20, 140, 900, 5);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_opacity' }, 0.16);
  });

  it.each(['light', 'dark'])('keeps cards and surfaces on the %s WebGL edge pass', (theme) => {
    document.documentElement.style.colorScheme = theme;
    addBox('article', {}, 'ui-card material-glass-elevated');
    addBox('article', { top: 140 }, 'ui-surface material-glass-elevated');
    const { gl } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    expect(gl.uniform1f).toHaveBeenCalledWith(
      { name: 'u_light_surface' },
      theme === 'light' ? 1 : 0,
    );
  });

  it.each(['opacity: 0', 'visibility: hidden', 'visibility: collapse', 'display: none'])(
    'releases hidden Glass and reactivates when %s clears',
    async (hidden) => {
      const card = addGlass();
      card.style.cssText = hidden;
      const { gl, frames } = mountScene();
      expect(gl.createProgram).not.toHaveBeenCalled();
      card.style.cssText = '';
      await vi.waitFor(() => {
        frames.flush(16);
        expect(gl.drawArrays).toHaveBeenCalledTimes(1);
      });
      card.style.cssText = hidden;
      await flushMutations();
      frames.flush(32);
      expect(document.querySelector('[data-neoverse-glass-renderer-canvas]')).toBeNull();
      expect(gl.loseContext).toHaveBeenCalledTimes(1);
    },
  );

  it('wakes from zero on a CSS fade and follows the surface across a transparent keyframe', () => {
    const glass = addGlass();
    glass.style.opacity = '0';
    const animation = mockAnimation(glass, [{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }]);
    mockDocumentMethod('getAnimations', () => [animation]);
    const { gl, frames } = mountScene();
    glass.dispatchEvent(new Event('animationstart', { bubbles: true }));
    glass.style.opacity = '0.5';
    frames.flush(16);
    frames.flush(32);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_opacity' }, 0.23);
    const canvas = glassCanvas();
    gl.drawArrays.mockClear();
    glass.style.opacity = '0';
    frames.flush(48);
    expect(gl.drawArrays).not.toHaveBeenCalled();
    glass.style.opacity = '1';
    frames.flush(64);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(glassCanvas()).toBe(canvas);
  });

  it('does not allocate for transparent ancestors and releases after the last visible rim', () => {
    const parent = addBox('section', {});
    parent.style.opacity = '0';
    addGlass({}, parent);
    const { gl, renderer } = mountScene();
    expect(gl.createProgram).not.toHaveBeenCalled();
    const sibling = addGlass({ top: 180 });
    renderer.refresh();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    parent.style.opacity = '0.5';
    sibling.style.visibility = 'hidden';
    renderer.refresh();
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_opacity' }, 0.23);
    parent.style.opacity = '0';
    renderer.refresh();
    expect(gl.loseContext).toHaveBeenCalledTimes(1);
  });

  it('bounds both the CSS and drawing extents on a long positioned body', () => {
    const root = document.documentElement;
    vi.spyOn(root, 'scrollHeight', 'get').mockReturnValue(50000);
    vi.spyOn(root, 'clientHeight', 'get').mockReturnValue(600);
    vi.spyOn(root, 'clientWidth', 'get').mockReturnValue(800);
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(500);
    setRect(document.body, { left: 8, top: -492, width: 784, height: 50000 });
    document.body.style.position = 'relative';
    try {
      addGlass();
      const { gl, renderer } = mountScene({ maxDevicePixelRatio: 1 });
      const canvas = glassCanvas();
      expect(canvas.style.height).toBe('600px');
      expect(canvas.style.width).toBe('800px');
      expect(canvas.style.top).toBe('492px');
      expect(canvas.style.left).toBe('-8px');
      setRect(canvas, { width: 800, height: 50000 });
      renderer.refresh();
      expect(gl.viewport).toHaveBeenLastCalledWith(0, 0, 800, 600);
      expect(canvas.height).toBe(600);
    } finally {
      document.body.style.removeProperty('position');
    }
  });

  it('reduces both axes together at the drawing buffer or viewport limit', () => {
    const gl = createFakeGl();
    gl.parameters[gl.MAX_VIEWPORT_DIMS] = [1200, 900];
    gl.parameters[gl.MAX_RENDERBUFFER_SIZE] = 1000;
    installCanvasContext({ webgl2: gl });
    vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(3);
    addGlass();
    const renderer = createTestRenderer();
    renderer.mount();
    setRect(glassCanvas(), { width: 800, height: 400 });
    renderer.refresh();
    expect(gl.viewport).toHaveBeenLastCalledWith(0, 0, 1000, 500);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_pixel_ratio' }, 1.25);
    setRect(glassCanvas(), { width: 320, height: 600 });
    renderer.refresh();
    expect(gl.viewport).toHaveBeenLastCalledWith(0, 0, 480, 900);
  });

  it('uses the fixed canvas viewport and clips each edge draw to its surface', () => {
    addGlass({ left: 30, top: 40, width: 100, height: 60 });
    const { gl, renderer } = mountScene({ maxDevicePixelRatio: 1 });
    setRect(glassCanvas(), { left: 10, top: 20, width: 240, height: 120 });
    gl.uniform2f.mockClear();
    gl.uniform4f.mockClear();
    renderer.refresh();
    expect(gl.viewport).toHaveBeenLastCalledWith(0, 0, 240, 120);
    expect(gl.uniform2f).toHaveBeenCalledWith({ name: 'u_viewport' }, 240, 120);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 20, 20, 100, 60);
    expect(gl.scissor).toHaveBeenLastCalledWith(20, 40, 100, 60);
    expect(gl.disable).toHaveBeenLastCalledWith(gl.SCISSOR_TEST);
  });

  it('keeps the entire scrolling scene painted and reuses its context for mixed scenes', () => {
    const host = document.createElement('section');
    host.style.maskImage = 'linear-gradient(black, transparent)';
    host.style.backgroundColor = 'rgb(244, 249, 252)';
    host.style.position = 'relative';
    document.body.append(host);
    const plate = addBox(
      'article',
      { left: 40, top: 30, width: 120, height: 60 },
      'material-glass-elevated',
      host,
    );
    const { gl, renderer } = mountScene();
    const canvas = glassCanvas(host);
    expect(canvas.style.position).toBe('absolute');

    // Refresh above the fold: scrolling back must reveal the original rim without another draw.
    setRect(canvas, { left: 10, top: -120, width: 300, height: 450 });
    setRect(plate, { left: 40, top: -90, width: 120, height: 60 });
    gl.uniform4f.mockClear();
    renderer.refresh();
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 30, 30, 120, 60);
    const outside = addBox(
      'aside',
      { left: 20, top: 40, width: 100, height: 50 },
      'material-glass-subtle',
    );
    renderer.refresh();
    expect(canvas.parentElement).toBe(document.body);
    expect(canvas.style.position).toBe('fixed');
    outside.remove();
    renderer.refresh();
    expect(canvas.parentElement).toBe(host);
    expect(canvas.style.position).toBe('absolute');
  });

  it('clips WebGL edges to overflow-clipping ancestors', () => {
    const viewport = addBox('section', { left: 20, top: 30, width: 80, height: 50 });
    viewport.style.overflow = 'hidden';
    addGlass({ left: 10, top: 20, width: 120, height: 80 }, viewport);
    const { gl, renderer } = mountScene({ maxDevicePixelRatio: 1 });
    setRect(glassCanvas(), { width: 200, height: 150 });
    gl.scissor.mockClear();
    renderer.refresh();
    expect(gl.scissor).toHaveBeenLastCalledWith(20, 70, 80, 50);
  });

  it('keeps sibling Glass edges clipped as a shared ancestor scrolls', () => {
    const scroller = addBox('section', { left: 20, top: 30, width: 120, height: 70 });
    scroller.style.overflow = 'auto';
    const clip = addBox('div', { left: 35, top: 60, width: 110, height: 50 }, '', scroller);
    clip.style.overflow = 'hidden';
    for (const left of [25, 90]) addGlass({ left, top: 10, width: 50, height: 120 }, clip);
    const { gl, frames } = mountScene({ maxDevicePixelRatio: 1 });
    setRect(glassCanvas(), { width: 200, height: 150 });
    for (const [timestamp, top, y, height] of [
      [1000, 60, 50, 40],
      [1008, 45, 55, 50],
    ] as const) {
      setRect(clip, { left: 35, top, width: 110, height: 50 });
      gl.scissor.mockClear();
      vi.mocked(scroller.getBoundingClientRect).mockClear();
      vi.mocked(clip.getBoundingClientRect).mockClear();
      scroller.dispatchEvent(new Event('scroll'));
      frames.flush(timestamp);
      expect(gl.scissor.mock.calls).toEqual([
        [35, y, 40, height],
        [90, y, 50, height],
      ]);
      expect(scroller.getBoundingClientRect).toHaveBeenCalledTimes(1);
      expect(clip.getBoundingClientRect).toHaveBeenCalledTimes(1);
    }
  });

  it('extends the tooltip contour to its resolved pointer while preserving zoom and clipping', () => {
    const viewport = addBox('section', { width: 300, height: 95 });
    viewport.style.overflow = 'hidden';
    viewport.style.scale = '1.5';
    const tooltip = addBox('div', { width: 150, height: 90 }, 'material-glass-subtle', viewport);
    tooltip.setAttribute('data-neoverse-tooltip-surface', '');
    tooltip.style.cssText =
      'overflow: visible; border: 1px solid transparent; border-radius: 12px;';
    Object.defineProperty(tooltip, 'offsetWidth', { value: 100 });
    const computedStyle = window.getComputedStyle.bind(window);
    const arrowStyle = document.createElement('div').style;
    arrowStyle.cssText = 'display: block; left: 40px; width: 16px; height: 6px;';
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) =>
      element === tooltip && pseudo === '::after' ? arrowStyle : computedStyle(element),
    );
    const { gl, renderer } = mountScene({ maxDevicePixelRatio: 1 });
    setRect(glassCanvas(), { width: 300, height: 150 });
    renderer.refresh();
    expect(gl.uniform3f).toHaveBeenCalledWith({ name: 'u_pointer' }, -13.5, 12, 9);
    expect(gl.uniform4f).toHaveBeenCalledWith(rect, 0, 0, 150, 99);
    expect(gl.uniform2f).toHaveBeenCalledWith({ name: 'u_rect_size' }, 150, 90);
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_radii' }, 18, 18, 18, 18);
    expect(gl.scissor).toHaveBeenLastCalledWith(0, 55, 150, 95);
    arrowStyle.display = 'none';
    gl.uniform3f.mockClear();
    renderer.refresh();
    expect(gl.uniform3f).toHaveBeenCalledWith({ name: 'u_pointer' }, 0, 0, 0);
    expect(gl.scissor).toHaveBeenLastCalledWith(0, 60, 150, 90);
  });
});
