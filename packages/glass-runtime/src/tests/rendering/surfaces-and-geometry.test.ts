import { describe, expect, it, vi } from 'vitest';
import {
  addBox,
  addGlass,
  addGlassTable,
  glassCanvas,
  mountScene,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

const rect = { name: 'u_rect' };

describe('Glass renderer surfaces and geometry', () => {
  registerGlassRendererSuiteHooks();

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
