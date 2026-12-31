import { describe, expect, it } from 'vitest';
import { glassRendererAttribute } from '../../index';
import { createFakeGl, installCanvasContext } from '../fake-webgl.test-support';
import {
  addBox,
  addGlass,
  createTestRenderer,
  flushMutations,
  glassCanvas,
  mockDocumentMethod,
  mountScene,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

const canvasSelector = '[data-neoverse-glass-renderer-canvas]';
const controlBox = { left: 20, top: 30, width: 180, height: 40 };
const elevated = 'material-glass-elevated';
const subtle = 'material-glass-subtle';

describe('Glass renderer core', () => {
  registerGlassRendererSuiteHooks();

  it('prefers WebGL2 and draws one shared canvas for top-level Glass', () => {
    const webgl2 = createFakeGl();
    installCanvasContext({ webgl2, webgl: createFakeGl() });
    addBox('article', { left: 20, top: 30 }, elevated);
    createTestRenderer({ maxDevicePixelRatio: 1 }).mount();
    expect(HTMLCanvasElement.prototype.getContext).toHaveBeenCalledWith(
      'webgl2',
      expect.objectContaining({ alpha: true }),
    );
    expect(HTMLCanvasElement.prototype.getContext).not.toHaveBeenCalledWith(
      'webgl',
      expect.anything(),
    );
    expect(document.querySelectorAll(canvasSelector)).toHaveLength(1);
    expect(document.documentElement.getAttribute(glassRendererAttribute)).toBe('webgl');
    expect(webgl2.drawArrays).toHaveBeenCalledTimes(1);
    expect(webgl2.blendFuncSeparate).toHaveBeenCalledWith(
      webgl2.SRC_ALPHA,
      webgl2.ONE_MINUS_SRC_ALPHA,
      webgl2.ONE,
      webgl2.ONE_MINUS_SRC_ALPHA,
    );
    expect(webgl2.uniform1f).toHaveBeenCalledWith({ name: 'u_pixel_ratio' }, 1);
  });

  it.each([
    [12, 1],
    [16, 2],
    [32, 7],
    [33, 8],
    [224, 8],
  ])('draws masked edges with %i WebGL1 fragment vectors', (vectors, capacity) => {
    const webgl = createFakeGl();
    webgl.parameters[webgl.MAX_FRAGMENT_UNIFORM_VECTORS] = vectors;
    installCanvasContext({ webgl });
    const surface = addGlass(controlBox);
    mockDocumentMethod('elementsFromPoint', () => [surface]);
    const count = Math.min(2, capacity);
    for (let i = 0; i < count; i++) {
      const panel = addBox('aside', { left: 10 + 100 * i, top: 20, width: 40, height: 20 });
      panel.dataset.neoverseGlassOccluder = 'topmost';
      panel.dataset.neoverseGlassEdgePass = 'css';
    }
    createTestRenderer().mount();
    expect(webgl.drawArrays).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll(canvasSelector)).toHaveLength(1);
    expect(webgl.uniform1f).toHaveBeenCalledWith({ name: 'u_mask_count' }, count);
    for (const name of ['u_occluders', 'u_occluder_basis', 'u_occluder_radii']) {
      const upload = webgl.uniform4fv.mock.calls.find(([location]) => location.name === name);
      expect(upload?.[1]).toHaveLength(capacity * 4);
    }
  });

  it.each(['11 fragment vectors', 'no high precision', 'unknown precision'])(
    'keeps CSS edges without retrying WebGL1 with %s until remount',
    async (limit) => {
      const webgl = createFakeGl();
      if (limit === '11 fragment vectors')
        webgl.parameters[webgl.MAX_FRAGMENT_UNIFORM_VECTORS] = 11;
      else if (limit === 'no high precision') {
        webgl.getShaderPrecisionFormat.mockReturnValue({ rangeMin: 0, rangeMax: 0, precision: 0 });
      } else webgl.getShaderPrecisionFormat.mockReturnValue(null);
      const contexts = { webgl };
      installCanvasContext(contexts);
      const surface = addGlass();
      surface.style.backdropFilter = 'blur(12px)';
      const renderer = createTestRenderer();
      renderer.mount();
      surface.style.opacity = '0.9';
      await flushMutations();
      renderer.refresh();
      expect(webgl.createShader).not.toHaveBeenCalled();
      expect(webgl.loseContext).toHaveBeenCalledTimes(1);
      expect(document.querySelector(canvasSelector)).toBeNull();
      expect(document.documentElement.hasAttribute(glassRendererAttribute)).toBe(false);
      expect(surface.style.backdropFilter).toBe('blur(12px)');

      renderer.destroy();
      contexts.webgl = createFakeGl();
      renderer.mount();
      expect(contexts.webgl.drawArrays).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ['shader allocation', 0, 0],
    ['vertex compilation', 1, 0],
    ['fragment compilation', 2, 0],
    ['program allocation', 2, 0],
    ['linking', 2, 1],
    ['compact WebGL1 linking', 2, 1],
    ['buffer allocation', 2, 1],
  ] as const)(
    'releases partial resources and keeps CSS edges when %s fails',
    (stage, shaders, programs) => {
      const gl = createFakeGl();
      if (stage === 'shader allocation') gl.createShader.mockReturnValueOnce(null);
      if (stage === 'vertex compilation') gl.getShaderParameter.mockReturnValueOnce(false);
      if (stage === 'fragment compilation') {
        gl.getShaderParameter.mockReturnValueOnce(true).mockReturnValueOnce(false);
      }
      if (stage === 'program allocation') gl.createProgram.mockReturnValueOnce(null);
      const compact = stage === 'compact WebGL1 linking';
      if (compact) gl.parameters[gl.MAX_FRAGMENT_UNIFORM_VECTORS] = 16;
      if (stage === 'linking' || compact) gl.getProgramParameter.mockReturnValueOnce(false);
      if (stage === 'buffer allocation') gl.createBuffer.mockReturnValueOnce(null);
      installCanvasContext(compact ? { webgl: gl } : { webgl2: gl });
      addGlass();
      const renderer = createTestRenderer();
      renderer.mount();
      renderer.refresh();
      expect(gl.deleteShader).toHaveBeenCalledTimes(shaders);
      expect(gl.deleteProgram).toHaveBeenCalledTimes(programs);
      expect(gl.createBuffer).toHaveBeenCalledTimes(stage === 'buffer allocation' ? 1 : 0);
      expect(gl.loseContext).toHaveBeenCalledTimes(1);
      expect(document.querySelector(canvasSelector)).toBeNull();
      expect(document.documentElement.hasAttribute(glassRendererAttribute)).toBe(false);
    },
  );

  it('keeps the CSS fallback when no WebGL context is available', () => {
    installCanvasContext();
    addGlass();
    createTestRenderer().mount();
    expect(document.querySelector(canvasSelector)).toBeNull();
    expect(document.documentElement.hasAttribute(glassRendererAttribute)).toBe(false);
  });

  it('does not treat particle capture clones as independent Glass surfaces', () => {
    const source = addBox('article', { width: 200, height: 120 }, elevated);
    const capture = document.createElement('div');
    capture.dataset.neoverseParticleCapture = '';
    const clone = source.cloneNode(true) as HTMLElement;
    setRect(clone, { width: 200, height: 120 });
    capture.append(clone);
    document.body.append(capture);
    const { gl } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(clone.style.length).toBe(0);
  });

  it('rasterizes only the perimeter of a large Glass panel', () => {
    const surface = addBox('article', { width: 960, height: 640 }, elevated);
    surface.style.borderRadius = '32px';
    const { gl } = mountScene({ maxDevicePixelRatio: 1 });
    const rasterized = gl.scissor.mock.calls.reduce(
      (sum, [, , width, height]) => sum + width * height,
      0,
    );
    expect(rasterized).toBeLessThan(960 * 640 * 0.35);
    expect(gl.drawArrays).toHaveBeenCalledTimes(4);
  });

  it('leaves CSS-selected surfaces on the library edge field', () => {
    const glass = addBox('article', {}, elevated);
    glass.dataset.neoverseGlassEdgePass = 'css';
    const { gl } = mountScene();
    expect(gl.drawArrays).not.toHaveBeenCalled();
  });

  it('does not render a separate Glass edge on the segmented selection', () => {
    const slider = addBox(
      'span',
      { left: 24, top: 30, width: 120, height: 36 },
      'ui-segmented-control__slider',
    );
    slider.style.setProperty('--neoverse-control-segmented-active-edge-display', 'block');
    slider.style.setProperty('--neoverse-material-edge-refraction-opacity', '0.34');
    const { gl } = mountScene();
    expect(gl.drawArrays).not.toHaveBeenCalled();
  });

  it.each([
    ['input', 'ui-input', 0.5],
    ['textarea', 'ui-textarea', 0.5],
    ['summary', 'ui-select', 0.5],
    ['span', 'ui-choice__control', 0.5],
    ['div', 'ui-select__popover', 0.54],
    ['details', 'ui-disclosure', 0.5],
  ] as const)(
    'draws the shared dark %s edge with tier optics and no material utility',
    (tag, className, opacity) => {
      document.documentElement.style.colorScheme = 'dark';
      const control = addBox(tag, controlBox, className);
      control.style.setProperty('--neoverse-material-edge-refraction-opacity', String(opacity));
      control.style.setProperty('--neoverse-material-edge-refraction-chroma', '0.12');
      control.style.backdropFilter = 'blur(12px)';
      const { gl } = mountScene();
      expect(document.querySelectorAll(canvasSelector)).toHaveLength(1);
      expect(glassCanvas().style.mixBlendMode).toBe('color-dodge');
      expect(gl.blendFuncSeparate).toHaveBeenLastCalledWith(
        gl.SRC_ALPHA,
        gl.ONE_MINUS_SRC_ALPHA,
        gl.ONE,
        gl.ONE_MINUS_SRC_ALPHA,
      );
      expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_light_surface' }, 0);
      expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_opacity' }, opacity);
      expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_chroma' }, 0.12);
      expect(gl.drawArrays).toHaveBeenCalledTimes(1);
      expect(control.style.backdropFilter).toBe('blur(12px)');
    },
  );

  it('draws Glass inside the summary but never in closed details content', () => {
    const outer = document.createElement('details');
    const summary = document.createElement('summary');
    const nested = document.createElement('details');
    addBox('span', controlBox, elevated, summary);
    addBox('div', { ...controlBox, left: 25, top: 90 }, elevated, nested);
    nested.open = true;
    outer.append(summary, nested);
    document.body.append(outer);
    const { gl, renderer } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    outer.open = true;
    gl.drawArrays.mockClear();
    renderer.refresh(true);
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    nested.open = false;
    gl.drawArrays.mockClear();
    renderer.refresh(true);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it.each(['component', 'prose'])(
    'updates the %s disclosure edge when its native details element opens',
    (kind) => {
      const details = addBox('details', controlBox);
      if (kind === 'component') details.className = 'ui-disclosure';
      else {
        const prose = document.createElement('article');
        prose.className = 'neoverse-prose';
        prose.append(details);
        document.body.append(prose);
      }
      const { gl, renderer } = mountScene();
      expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 20, 30, 180, 40);
      details.open = true;
      setRect(details, { ...controlBox, height: 100 });
      renderer.refresh();
      expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_rect' }, 20, 30, 180, 100);
    },
  );

  it.each(['disabled', 'readonly'])('retains the dark Glass edge on %s inputs', (state) => {
    document.documentElement.style.colorScheme = 'dark';
    const input = addBox('input', controlBox, 'ui-input');
    input.setAttribute(state, '');
    const { gl } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_opacity' }, 0.46);
  });

  it('does not flatten an inherited surface merely because it is inside an implicit form plate', () => {
    const popover = addBox(
      'div',
      { left: 10, top: 10, width: 200, height: 100 },
      'ui-select__popover',
    );
    const child = addBox('div', { left: 30, top: 30, width: 80, height: 40 }, subtle, popover);
    child.dataset.neoverseGlassNesting = 'inherit';
    const { gl } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
  });

  it('deduplicates renderers, draws independent nested Glass, and ignores hidden surfaces', () => {
    const outer = addBox('article', { width: 300, height: 200 }, 'material-glass-immersive');
    const panel = { width: 100, height: 80 };
    const control = { width: 100, height: 32 };
    addBox('div', panel, subtle, outer);
    const inherited = addBox('div', panel, subtle, outer);
    inherited.dataset.neoverseGlassNesting = 'inherit';
    addBox('div', control, `ui-segmented-control ${subtle}`, outer);
    addBox('button', control, `ui-button ${subtle}`, outer);
    const hidden = addBox('div', panel, subtle, outer);
    hidden.style.display = 'none';
    addBox('div', { width: 0, height: 0 }, subtle, outer);
    addBox('div', { ...panel, left: window.innerWidth + 10, top: 20 }, subtle, outer);
    const gl = createFakeGl();
    installCanvasContext({ webgl2: gl });
    const first = createTestRenderer();
    const second = createTestRenderer();
    first.mount();
    second.mount();
    expect(document.querySelectorAll(canvasSelector)).toHaveLength(1);
    expect(gl.drawArrays).toHaveBeenCalledTimes(4);
    second.destroy();
    first.destroy();
  });

  it('removes a stale shared canvas before mounting a replacement runtime', () => {
    const staleCanvas = document.createElement('canvas');
    staleCanvas.setAttribute('data-neoverse-glass-renderer-canvas', 'true');
    document.body.append(staleCanvas);
    document.documentElement.setAttribute(glassRendererAttribute, 'webgl');
    const { gl } = mountScene();
    expect(staleCanvas.isConnected).toBe(false);
    expect(document.querySelector(canvasSelector)).toBeNull();
    expect(gl.drawArrays).not.toHaveBeenCalled();
  });
});
