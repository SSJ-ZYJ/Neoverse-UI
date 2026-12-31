import { describe, expect, it, vi } from 'vitest';
import { glassRendererAttribute } from '../../index';
import { createFakeGl, installCanvasContext } from '../fake-webgl.test-support';
import {
  addBox,
  addGlass,
  addGlassTable,
  createTestRenderer,
  flushMutations,
  glassCanvas,
  installResizeObserver,
  mountScene,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

const canvasSelector = '[data-neoverse-glass-renderer-canvas]';

describe('Glass renderer lifecycle and observers', () => {
  registerGlassRendererSuiteHooks();

  it.each(['light', 'dark'])('restores %s Glass with the overlay fallback', (theme) => {
    addGlass();
    document.documentElement.style.colorScheme = theme;
    const css = window.CSS;
    vi.spyOn(css, 'supports').mockReturnValue(false);
    vi.spyOn(window, 'CSS', 'get').mockReturnValue(css);
    const gl = createFakeGl();
    const contexts = { webgl2: gl };
    installCanvasContext(contexts);
    const renderer = createTestRenderer();
    renderer.mount();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    const canvas = glassCanvas();
    gl.isContextLost.mockReturnValue(true);
    const contextLost = new Event('webglcontextlost', { cancelable: true });
    canvas.dispatchEvent(contextLost);
    expect(contextLost.defaultPrevented).toBe(true);
    expect(canvas.isConnected).toBe(true);
    expect(canvas.style.display).toBe('none');
    expect(document.documentElement.hasAttribute(glassRendererAttribute)).toBe(false);

    expect(gl.loseContext).not.toHaveBeenCalled();
    gl.isContextLost.mockReturnValue(false);
    contexts.webgl2 = createFakeGl();
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    const restored = glassCanvas();
    expect(restored).not.toBe(canvas);
    expect(restored.style.display).toBe('block');
    expect(restored.style.mixBlendMode).toBe('overlay');
    expect(document.documentElement.getAttribute(glassRendererAttribute)).toBe('webgl');
    expect(gl.deleteProgram).not.toHaveBeenCalled();
    expect(gl.deleteBuffer).not.toHaveBeenCalled();
    expect(gl.loseContext).toHaveBeenCalledTimes(1);
    expect(contexts.webgl2.drawArrays).toHaveBeenCalledTimes(1);
    expect(contexts.webgl2.loseContext).not.toHaveBeenCalled();
    const lateLoss = new Event('webglcontextlost', { cancelable: true });
    canvas.dispatchEvent(lateLoss);
    expect(lateLoss.defaultPrevented).toBe(false);
    expect(glassCanvas()).toBe(restored);
    renderer.destroy();
    expect(contexts.webgl2.loseContext).toHaveBeenCalledTimes(1);
  });

  it('does not release an already lost context or react to a restore after destroy', () => {
    addGlass();
    const { gl, renderer } = mountScene();
    const canvas = glassCanvas();
    gl.isContextLost.mockReturnValue(true);
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    renderer.destroy();
    gl.isContextLost.mockReturnValue(false);
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    expect(gl.loseContext).not.toHaveBeenCalled();
    expect(gl.deleteBuffer).not.toHaveBeenCalled();
    expect(gl.deleteProgram).not.toHaveBeenCalled();
    expect(document.querySelector(canvasSelector)).toBeNull();
    expect(document.documentElement.hasAttribute(glassRendererAttribute)).toBe(false);
  });

  it('releases objects and restores CSS when explicit context loss is unavailable', () => {
    addGlass();
    const { gl, renderer } = mountScene();
    gl.getExtension.mockReturnValue(null);
    renderer.destroy();
    expect(gl.deleteProgram).toHaveBeenCalledTimes(1);
    expect(gl.deleteBuffer).toHaveBeenCalledTimes(1);
    expect(gl.loseContext).not.toHaveBeenCalled();
    expect(document.querySelector(canvasSelector)).toBeNull();
    expect(document.documentElement.hasAttribute(glassRendererAttribute)).toBe(false);
  });

  it('owns one canvas, releases optical resources and can remount after destroy', () => {
    addGlass();
    const { gl, renderer } = mountScene();
    renderer.mount();
    expect(document.querySelectorAll(canvasSelector)).toHaveLength(1);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);

    renderer.destroy();
    expect(document.querySelector(canvasSelector)).toBeNull();
    expect(document.documentElement.hasAttribute(glassRendererAttribute)).toBe(false);
    expect(gl.deleteProgram).toHaveBeenCalledTimes(1);
    expect(gl.deleteBuffer).toHaveBeenCalledTimes(1);
    expect(gl.loseContext).toHaveBeenCalledTimes(1);

    renderer.mount();
    expect(document.querySelectorAll(canvasSelector)).toHaveLength(1);
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    renderer.destroy();
    renderer.destroy();
    expect(gl.loseContext).toHaveBeenCalledTimes(2);
  });

  it('unobserves Glass elements that leave the renderer ownership set', () => {
    const { observe, unobserve } = installResizeObserver();
    const glass = addGlass();
    const { renderer } = mountScene();
    expect(observe).toHaveBeenCalledWith(glass);
    glass.dataset.neoverseGlassEdgePass = 'css';
    renderer.refresh();
    expect(unobserve).toHaveBeenCalledWith(glass);
  });

  it('observes table resizes without tracking individual cells during scrolling', () => {
    const { observe, unobserve } = installResizeObserver();
    const { table, first, second } = addGlassTable();
    const { renderer } = mountScene();
    expect(observe).toHaveBeenCalledWith(table);
    expect(observe).not.toHaveBeenCalledWith(first);
    expect(observe).not.toHaveBeenCalledWith(second);
    table.remove();
    renderer.refresh();
    expect(unobserve).toHaveBeenCalledWith(table);
  });

  it.each(['solid', 'frosted'])(
    'allocates only for Glass and releases it again under %s',
    async (material) => {
      const region = document.createElement('section');
      region.dataset.neoverseMaterial = material;
      const card = addBox('article', {}, 'material-role-panel', region);
      const frosted = addBox(
        'article',
        { top: 100 },
        'material-role-panel material-frosted',
        region,
      );
      frosted.dataset.neoverseMaterial = 'glass';
      document.body.append(region);
      const { gl, frames } = mountScene();
      expect(gl.createProgram).not.toHaveBeenCalled();
      expect(document.documentElement.hasAttribute(glassRendererAttribute)).toBe(false);

      card.dataset.neoverseMaterial = 'glass';
      await vi.waitFor(() => {
        frames.flush(1100);
        expect(gl.drawArrays).toHaveBeenCalledTimes(1);
      });
      expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_edge_width' }, 1.25);
      expect(document.querySelector(canvasSelector)).not.toBeNull();

      delete card.dataset.neoverseMaterial;
      await vi.waitFor(() => {
        frames.flush(1200);
        expect(document.querySelector(canvasSelector)).toBeNull();
      });
      expect(gl.drawArrays).toHaveBeenCalledTimes(1);
      expect(gl.deleteProgram).toHaveBeenCalledTimes(1);
      expect(gl.deleteBuffer).toHaveBeenCalledTimes(1);
      expect(gl.loseContext).toHaveBeenCalledTimes(1);
      expect(document.documentElement.hasAttribute(glassRendererAttribute)).toBe(false);
    },
  );

  it('stops drawing internal form and prose edges under a Frosted boundary', async () => {
    const region = document.createElement('section');
    region.className = 'neoverse-prose';
    const details = addBox('details', { top: 50 }, '', region);
    addBox('span', { top: 100 }, 'ui-choice__control', region);
    document.body.append(region);
    const { gl, frames } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    gl.drawArrays.mockClear();

    region.dataset.neoverseMaterial = 'frosted';
    await vi.waitFor(() => {
      frames.flush(1000);
      expect(document.querySelector(canvasSelector)).toBeNull();
    });
    expect(gl.drawArrays).not.toHaveBeenCalled();
    details.dataset.neoverseMaterial = 'glass';
    await vi.waitFor(() => {
      frames.flush(1100);
      expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    });
    region.classList.remove('neoverse-prose');
    await vi.waitFor(() => {
      frames.flush(1200);
      expect(document.querySelector(canvasSelector)).toBeNull();
    });
    expect(gl.loseContext).toHaveBeenCalledTimes(2);
  });

  it('reacts to local CSS edge ownership through the mutation observer', async () => {
    const glass = addGlass();
    const { gl, frames } = mountScene();
    gl.drawArrays.mockClear();
    glass.dataset.neoverseGlassEdgePass = 'css';
    await flushMutations();
    frames.flush(1000);
    expect(gl.drawArrays).not.toHaveBeenCalled();
    delete glass.dataset.neoverseGlassEdgePass;
    await flushMutations();
    frames.flush(1100);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it('keeps scrolling subtrees off the shared canvas while sibling surfaces still draw', async () => {
    const section = document.createElement('section');
    section.dataset.neoverseGlassEdgePass = 'css';
    addGlass({ top: 20 }, section);
    document.body.append(section);
    addGlass({ top: 240 });
    const { gl, frames } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);

    gl.drawArrays.mockClear();
    delete section.dataset.neoverseGlassEdgePass;
    await vi.waitFor(() => expect(frames.size()).toBeGreaterThan(0));
    frames.flush(1100);
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    gl.drawArrays.mockClear();
    section.dataset.neoverseGlassEdgePass = 'css';
    await vi.waitFor(() => expect(frames.size()).toBeGreaterThan(0));
    frames.flush(1200);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it('reacts when a nested Glass surface switches between local and inherited ownership', async () => {
    const outer = addBox('article', { width: 320, height: 200 }, 'material-role-panel');
    const nested = addBox('div', { width: 160, height: 96 }, 'material-glass-subtle', outer);
    const { gl, frames } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    gl.drawArrays.mockClear();
    nested.dataset.neoverseGlassNesting = 'inherit';
    await flushMutations();
    frames.flush(1000);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    gl.drawArrays.mockClear();
    delete nested.dataset.neoverseGlassNesting;
    await flushMutations();
    frames.flush(1100);
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
  });

  it('coalesces repeated scroll refresh requests into one animation frame', () => {
    const glass = addGlass();
    const { gl, frames } = mountScene();
    gl.drawArrays.mockClear();
    setRect(glass, { top: 24 });
    for (let index = 0; index < 3; index++) window.dispatchEvent(new Event('scroll'));
    expect(frames.size()).toBe(1);
    frames.flush(0);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it.each([
    [1.5, 1.5],
    [Number.NaN, 2],
  ])('applies a device pixel ratio cap of %s or the default', (maxDevicePixelRatio, expected) => {
    vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(3);
    addGlass();
    const { gl } = mountScene({ maxDevicePixelRatio });
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_pixel_ratio' }, expected);
  });

  it('retains native phone pixels but bounds both planes on large high-density displays', () => {
    vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(3);
    addGlass();
    const { gl, renderer } = mountScene();
    const canvas = glassCanvas();
    setRect(canvas, { width: 390, height: 844 });
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1920);
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(1080);
    renderer.refresh();
    expect(gl.viewport).toHaveBeenLastCalledWith(0, 0, 1170, 2532);
    setRect(canvas, { width: 1920, height: 1080 });
    renderer.refresh();
    expect(gl.viewport).toHaveBeenLastCalledWith(0, 0, 3840, 2160);
  });

  it('coalesces rapid zoom changes without losing the final canvas size and edge position', () => {
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(640);
    const height = vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(480);
    const ratio = vi.spyOn(window, 'devicePixelRatio', 'get').mockReturnValue(3);
    const glass = addGlass();
    const { gl, frames } = mountScene();
    const canvas = glassCanvas();
    expect([canvas.width, canvas.height]).toEqual([1920, 1440]);

    width.mockReturnValue(800);
    height.mockReturnValue(500);
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('resize'));
    frames.flush(1000);
    expect([canvas.width, canvas.height]).toEqual([2400, 1500]);
    expect(gl.viewport).toHaveBeenLastCalledWith(0, 0, 2400, 1500);
    expect(gl.uniform2f).toHaveBeenCalledWith({ name: 'u_viewport' }, 800, 500);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_pixel_ratio' }, 3);

    gl.clear.mockClear();
    width.mockReturnValue(720);
    height.mockReturnValue(450);
    ratio.mockReturnValue(1.5);
    setRect(glass, { left: 36, top: 24 });
    window.dispatchEvent(new Event('resize'));
    frames.flush(1008);
    expect(gl.clear).not.toHaveBeenCalled();
    frames.flush(1016);
    expect(gl.viewport).toHaveBeenLastCalledWith(0, 0, 1080, 675);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_pixel_ratio' }, 1.5);
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 36, 24, 240, 120);
    expect(gl.clear).toHaveBeenCalledTimes(1);
    expect(frames.size()).toBe(0);
  });

  it('defers rendering while the document is hidden and refreshes once visible again', () => {
    addGlass();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    const { gl, frames } = mountScene();
    gl.drawArrays.mockClear();
    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('scroll'));
    expect(frames.size()).toBe(0);
    expect(gl.drawArrays).not.toHaveBeenCalled();

    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(frames.size()).toBe(1);
    frames.flush(1000);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it('keeps zero optical resources across rapid Solid and Frosted toggles until Glass is active', async () => {
    const region = document.createElement('section');
    region.dataset.neoverseMaterial = 'solid';
    addBox('article', {}, 'material-role-panel', region);
    document.body.append(region);
    const { gl, frames } = mountScene();
    region.dataset.neoverseMaterial = 'frosted';
    region.dataset.neoverseMaterial = 'solid';
    region.dataset.neoverseMaterial = 'frosted';
    await flushMutations();
    frames.flush(1000);
    expect(gl.createProgram).not.toHaveBeenCalled();
    expect(document.querySelector(canvasSelector)).toBeNull();

    region.dataset.neoverseMaterial = 'glass';
    region.dataset.neoverseMaterial = 'solid';
    await flushMutations();
    frames.flush(1100);
    expect(document.querySelector(canvasSelector)).toBeNull();
    expect(document.documentElement.hasAttribute(glassRendererAttribute)).toBe(false);
  });
});
