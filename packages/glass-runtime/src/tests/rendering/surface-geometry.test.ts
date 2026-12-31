import { describe, expect, it, vi } from 'vitest';
import {
  addBox,
  addGlass,
  glassCanvas,
  mockDocumentMethod,
  mountScene,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

const elevated = 'material-glass-elevated';
const setOffsetBox = (element: HTMLElement, width: number, height: number): void => {
  Object.defineProperty(element, 'offsetWidth', { value: width });
  Object.defineProperty(element, 'offsetHeight', { value: height });
};

describe('Glass surface geometry and top-layer exclusion', () => {
  registerGlassRendererSuiteHooks();

  it('uploads rotated basis and uninflated local box instead of an inflated AABB', () => {
    // Exact AABB of a 300x120 box rotated -3deg and scaled 0.96 around (250, 160).
    const rad = (-3 * Math.PI) / 180;
    const c = Math.abs(Math.cos(rad)) * 0.96;
    const s = Math.abs(Math.sin(rad)) * 0.96;
    const width = 300 * c + 120 * s;
    const height = 300 * s + 120 * c;
    const card = addBox(
      'article',
      { left: 250 - width / 2, top: 160 - height / 2, width, height },
      elevated,
    );
    card.style.rotate = '-3deg';
    card.style.scale = '0.96';
    setOffsetBox(card, 300, 120);
    const { gl } = mountScene({ maxDevicePixelRatio: 1 });
    const size = gl.uniform2f.mock.calls.find(([location]) => location?.name === 'u_rect_size');
    expect(size?.[1]).toBeCloseTo(288, 1);
    expect(size?.[2]).toBeCloseTo(115.2, 1);
    const basis = gl.uniform4f.mock.calls.find(([location]) => location?.name === 'u_basis');
    expect(basis?.[1]).toBeCloseTo(Math.cos(rad), 4);
    expect(basis?.[2]).toBeCloseTo(Math.sin(rad), 4);
    expect(basis?.[3]).toBeCloseTo(-Math.sin(rad), 4);
    expect(basis?.[4]).toBeCloseTo(Math.cos(rad), 4);
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it('keeps a rounded button aligned when magnifying a fractional-width border box', () => {
    const stage = document.createElement('div');
    stage.style.scale = '4';
    document.body.append(stage);
    const button = addBox(
      'button',
      { left: 12.5, top: 20.25, width: 194, height: 128 },
      'ui-button material-glass-subtle',
      stage,
    );
    button.style.borderRadius = '8px';
    // A 48.5px layout width rounds up through offsetWidth, but not on screen.
    setOffsetBox(button, 49, 32);
    const { gl } = mountScene({ maxDevicePixelRatio: 1 });
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_radii' }, 32, 32, 32, 32);
  });

  it.each([
    ['', 100, 60, [0, 0, 0, 0]],
    ['12px', 100, 60, [12, 12, 12, 12]],
    ['50%', 200, 200, [100, 100, 100, 100]],
    // CSS §4.5: the vertical ratio 40/80 limits the horizontal ratio 100/160.
    ['80px 80px 0px 0px', 100, 40, [40, 0, 0, 40]],
  ] as const)('resolves CSS radius "%s" on a %d × %d surface', (radius, width, height, radii) => {
    const glass = addGlass({ width, height });
    if (radius) glass.style.borderRadius = radius;
    const { gl } = mountScene({ maxDevicePixelRatio: 1 });
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_radii' }, ...radii);
  });

  it.each([
    ['border-radius', '50%'],
    ['border-top-left-radius', '24px 12px'],
    ['border-top-right-radius', '15% 24px'],
  ])(
    'uses the browser contour for elliptical %s: %s and returns to WebGL when circular',
    (key, value) => {
      const glass = addGlass({ width: 200, height: 100 });
      addGlass({ left: 400 });
      // happy-dom drops two-axis longhands. Supply the CSSOM value and
      // exercise the actual authored declarations in the Chromium spec.
      const computed = window.getComputedStyle.bind(window);
      let circular = false;
      glass.style.setProperty(key, value);
      const css = new Proxy(computed(glass), {
        get(style, property) {
          if (circular && property === 'borderTopLeftRadius') return '25% 50%';
          if (!circular && property === 'borderTopLeftRadius' && key === 'border-top-left-radius')
            return value;
          if (!circular && property === 'borderTopRightRadius' && key === 'border-top-right-radius')
            return value;
          if (property === 'getPropertyValue') return style.getPropertyValue.bind(style);
          return Reflect.get(style, property);
        },
      });
      vi.spyOn(window, 'getComputedStyle').mockImplementation((node, pseudo) =>
        node === glass && !pseudo ? css : computed(node, pseudo),
      );
      const { gl, renderer } = mountScene();
      expect(glass.dataset.neoverseGlassEdgePass).toBe('css');
      expect(gl.drawArrays).toHaveBeenCalledTimes(1);
      glass.style.removeProperty(key);
      circular = true;
      renderer.refresh();
      expect(glass.dataset.neoverseGlassEdgePass).toBeUndefined();
      expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_radii' }, 0, 0, 0, 50);
      expect(gl.drawArrays).toHaveBeenCalledTimes(3);
    },
  );

  it('keeps a custom exponent in CSS and restores the shared Continuous profile', () => {
    const glass = addGlass();
    glass.style.borderRadius = '20px';
    const style = getComputedStyle(glass);
    const read = style.getPropertyValue.bind(style);
    let shape = 'superellipse(2.4)';
    vi.spyOn(style, 'getPropertyValue').mockImplementation((name) =>
      name === 'corner-shape' ? shape : read(name),
    );
    const { gl, renderer } = mountScene();
    expect(glass.dataset.neoverseGlassEdgePass).toBe('css');
    expect(gl.drawArrays).not.toHaveBeenCalled();
    shape = 'superellipse(1.58496)';
    renderer.refresh();
    expect(glass.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_radii' }, -20, -20, -20, -20);
  });

  it('respects separate horizontal and vertical scales without downgrading planar matrix3d', () => {
    const glass = addGlass();
    glass.style.borderRadius = '12px';
    glass.style.transform = 'matrix3d(2,0,0,0,0,1,0,0,0,0,1,0,10,0,0,1)';
    const { gl, renderer } = mountScene();
    expect(glass.dataset.neoverseGlassEdgePass).toBe('css');
    glass.style.transform = 'matrix3d(2,0,0,0,0,2,0,0,0,0,1,0,10,0,0,1)';
    renderer.refresh();
    expect(glass.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_radii' }, 24, 24, 24, 24);
  });

  it('scales the WebGL corner radius to match a zoomed parent', () => {
    const parent = document.createElement('div');
    parent.style.zoom = '1.5';
    document.body.append(parent);
    const glass = addGlass({ width: 150, height: 90 }, parent);
    glass.style.borderRadius = '12px';
    const { gl } = mountScene();
    expect(gl.uniform4f).toHaveBeenCalledWith({ name: 'u_radii' }, 18, 18, 18, 18);
  });

  it('attenuates WebGL edge opacity under filter blur and restores it when blur clears', () => {
    const card = addBox('article', { width: 200, height: 100 }, elevated);
    card.style.setProperty('--neoverse-material-edge-refraction-opacity', '0.5');
    card.style.filter = 'blur(8px)';
    const { gl, renderer } = mountScene();
    const blurred = gl.uniform1f.mock.calls.find(([location]) => location?.name === 'u_opacity');
    expect(blurred?.[1]).toBeCloseTo(0.5 / (1 + 8 * 0.5), 4);
    card.style.filter = 'blur(0px)';
    gl.uniform1f.mockClear();
    renderer.refresh();
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_opacity' }, 0.5);
  });

  it('draws the card rim without duplicating native and fallback overlay rims', () => {
    const card = addBox('article', { left: 40, top: 40, width: 300, height: 200 }, elevated);
    const modal = addBox('dialog', { left: 60, top: 60, width: 200, height: 140 }, elevated);
    modal.open = true;
    modal.style.display = 'block';
    modal.style.setProperty('overlay', 'auto');
    addBox(
      'button',
      { left: 80, top: 90, width: 100, height: 32 },
      'ui-button material-glass-subtle',
      modal,
    );
    addBox(
      'div',
      { left: 400, top: 40, width: 180, height: 100 },
      `ui-overlay-panel ${elevated} ui-overlay-panel--fallback-open`,
    );
    mockDocumentMethod('elementsFromPoint', () => [modal, card]);
    const { gl } = mountScene({ maxDevicePixelRatio: 1 });
    const rectangles = gl.uniform4f.mock.calls.filter(([location]) => location?.name === 'u_rect');
    expect(rectangles).toEqual([[{ name: 'u_rect' }, 40, 40, 300, 200]]);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_occluder_count' }, 1);
  });

  it('does not clip position:fixed glass surfaces against ordinary overflow:hidden ancestors', () => {
    const wrapper = addBox('div', { width: 100, height: 100 });
    wrapper.style.overflow = 'hidden';
    const toast = addBox(
      'div',
      { left: 200, top: 200, width: 180, height: 40 },
      `ui-toast ${elevated}`,
      wrapper,
    );
    toast.style.position = 'fixed';
    const { gl, renderer } = mountScene({ maxDevicePixelRatio: 1 });
    setRect(glassCanvas(), { width: 800, height: 600 });
    gl.drawArrays.mockClear();
    gl.scissor.mockClear();
    renderer.refresh();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    expect(gl.scissor).toHaveBeenLastCalledWith(200, 360, 180, 40);
  });
});
