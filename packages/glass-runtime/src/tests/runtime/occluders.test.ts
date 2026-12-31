import { describe, expect, it, vi } from 'vitest';
import { collectOccluders, surfaceOcclusionProps } from '../../index';
import { createFakeGl, installCanvasContext } from '../fake-webgl.test-support';
import {
  addBox,
  createTestRenderer,
  flushMutations,
  mockDocumentMethod,
  mountScene,
  registerGlassRendererSuiteHooks,
  setRect,
} from '../runtime.test-support';

const cardBox = { left: 100, top: 100, width: 400, height: 600 };
const overlayBox = { left: 80, top: 130, width: 80, height: 60 };
const elevated = 'material-glass-elevated';
const countUniform = { name: 'u_occluder_count' };

// Candidate visibility is cached for one frame; measure afresh after a scene change.
function masks(
  surface: HTMLElement,
  candidates: HTMLElement[] = [],
  context: Parameters<typeof collectOccluders>[6] = {},
  includeInterior = false,
) {
  return collectOccluders(
    surface,
    surface.getBoundingClientRect(),
    document,
    window,
    candidates.map((element) => ({ element, rect: element.getBoundingClientRect() })),
    includeInterior,
    context,
  );
}

function stackedPlates() {
  const carrier = addBox('div', { left: 100, top: 100, width: 500, height: 360 }, elevated);
  const plate = addBox('div', { left: 500, top: 60, width: 160, height: 160 }, elevated);
  carrier.style.cssText = 'position: relative; z-index: 1';
  plate.style.cssText = 'position: relative; z-index: 4; pointer-events: none';
  mockDocumentMethod('elementsFromPoint', () => [carrier]);
  return { carrier, plate };
}

describe('Glass renderer occluders', () => {
  registerGlassRendererSuiteHooks();

  it('masks only the edge below the drawer in paint order', () => {
    const drawer = addBox('aside', { width: 296, height: 800 }, elevated);
    const card = addBox(
      'article',
      { left: 200, top: 100, width: 460, height: 171 },
      `ui-card ${elevated}`,
    );
    mockDocumentMethod('elementsFromPoint', (x, y) =>
      x < 296 && y < 800 ? [drawer, card] : [card],
    );
    const { gl } = mountScene({ maxDevicePixelRatio: 1 });
    expect(gl.uniform1f).toHaveBeenCalledWith(countUniform, 0);
    expect(gl.uniform1f).toHaveBeenCalledWith(countUniform, 1);
    const upload = gl.uniform4fv.mock.calls.find(([location]) => location?.name === 'u_occluders');
    expect(upload?.[1].slice(0, 4)).toEqual(new Float32Array([0, 0, 296, 800]));
  });

  it('updates masks when a stationary topmost panel fades, reopens and moves away', () => {
    const button = addBox('button', { left: 100, top: 100, width: 80, height: 32 }, elevated);
    const panel = addBox('section', { left: 50, top: 50, width: 300, height: 300 });
    panel.dataset.neoverseGlassOccluder = 'topmost';
    panel.dataset.neoverseGlassEdgePass = 'css';
    // CSS transitions change computed opacity without mutating the style attribute.
    const computed = window.getComputedStyle.bind(window);
    const panelStyle = document.createElement('section').style;
    panelStyle.opacity = '0';
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) =>
      element === panel ? panelStyle : computed(element),
    );
    const hitTest = vi.fn(() => [button]);
    mockDocumentMethod('elementsFromPoint', hitTest);
    const { gl, renderer } = mountScene();
    const expectMask = (count: number) => {
      expect(gl.uniform1f).toHaveBeenCalledWith(countUniform, count);
      gl.uniform1f.mockClear();
    };
    expectMask(0);
    panelStyle.opacity = '0.2';
    renderer.refresh(false);
    expectMask(1);
    expect(hitTest).toHaveBeenCalled();
    hitTest.mockClear();
    panelStyle.opacity = '1';
    renderer.refresh(false);
    expect(gl.uniform1f).not.toHaveBeenCalled();
    renderer.refresh(true);
    expectMask(1);
    expect(hitTest).not.toHaveBeenCalled();

    panelStyle.opacity = '0';
    renderer.refresh(false);
    expectMask(0);
    panelStyle.opacity = '1';
    renderer.refresh(false);
    expectMask(1);
    setRect(panel, { left: 400, top: 50, width: 300, height: 300 });
    renderer.refresh(false);
    expectMask(0);
  });

  it('only probes reachable masks in a scene with declared surfaces', () => {
    const region = document.createElement('section');
    for (const [name, value] of Object.entries(surfaceOcclusionProps))
      region.setAttribute(name, value);
    document.body.append(region);
    const card = addBox('article', { left: 200, top: 100, width: 460, height: 170 }, '', region);
    const box = { left: 120, top: 160, width: 160, height: 50 };
    const breakout = addBox('aside', box, '', region);
    const rect = breakout.getBoundingClientRect();
    const hitTest = vi.fn((x: number, y: number) =>
      x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
        ? [breakout, card]
        : [card],
    );
    expect(masks(card, [breakout], { hitTest })).toMatchObject([box]);
    expect(
      hitTest.mock.calls.every(([x, y]) => x <= rect.right && y >= rect.top && y <= rect.bottom),
    ).toBe(true);
    hitTest.mockClear();
    setRect(breakout, { ...box, left: 820 });
    expect(masks(card, [breakout], { hitTest })).toEqual([]);
    expect(hitTest).not.toHaveBeenCalled();
  });

  it('sorts the overlays above the surface by intersection and ignores descendants', () => {
    const scrim = addBox('button', { width: 1100, height: 800 });
    const drawer = addBox('aside', { width: 296, height: 800 });
    const card = addBox('article', { left: 300, top: 100, width: 460, height: 171 });
    const badge = addBox('span', { left: 510, top: 150, width: 40, height: 70 }, '', card);
    mockDocumentMethod('elementsFromPoint', (x, y) => {
      if (x < 320 && y < 800) return [scrim, drawer, card];
      if (x > 500 && y > 150 && y < 220) return [badge, card];
      return [card];
    });
    expect(masks(card).map((mask) => mask.width)).toEqual([1100, 296]);
  });

  it('uses the supplied hit test for visible overlays between the fixed sample points', () => {
    const card = addBox('article', cardBox);
    const overlay = addBox('aside', overlayBox);
    mockDocumentMethod('elementsFromPoint', () => {
      throw new Error('the per-frame cache must own hit testing');
    });
    const hitTest = vi.fn((x: number, y: number) =>
      x >= 80 && x <= 160 && y >= 130 && y <= 190 ? [overlay, card] : [card],
    );
    expect(masks(card, [overlay], { hitTest })).toMatchObject([overlayBox]);
    expect(hitTest).toHaveBeenCalled();
    overlay.style.opacity = '0';
    expect(masks(card, [overlay], { hitTest })).toEqual([]);
  });

  it('does not let a transparent native choice input mask its visible control', () => {
    const label = document.createElement('label');
    document.body.append(label);
    const native = addBox('input', { left: 20, top: 30, width: 100, height: 40 }, '', label);
    const control = addBox('span', { left: 20, top: 30, width: 20, height: 20 }, '', label);
    mockDocumentMethod('elementsFromPoint', () => [native, control, label]);
    native.style.opacity = '0';
    expect(masks(control)).toEqual([]);
    native.style.opacity = '1';
    expect(masks(control)).toHaveLength(1);
  });

  it('finds a nested Glass overlay over the inside of a table grid', () => {
    const table = addBox('table', { left: 20, top: 20, width: 400, height: 300 });
    const cell = table.insertRow().insertCell();
    const overlay = addBox('div', { left: 150, top: 100, width: 80, height: 60 }, '', cell);
    mockDocumentMethod('elementsFromPoint', (x, y) =>
      x >= 150 && x <= 230 && y >= 100 && y <= 160 ? [overlay, cell, table] : [cell, table],
    );
    expect(masks(table, [overlay])).toEqual([]);
    expect(masks(table, [overlay], {}, true)).toHaveLength(1);
  });

  it('keeps the dismiss circle intact where it overlaps a topmost toast', () => {
    // Positive stacking level wins even if the badge comes first in the DOM.
    const dismiss = addBox('button', { left: 256, top: 92, width: 24, height: 24 });
    const body = addBox('div', { left: 100, top: 100, width: 172, height: 36 });
    body.style.cssText = 'position: relative; border-radius: 18px';
    dismiss.style.cssText = 'position: absolute; z-index: 2; border-radius: 50px';
    const candidates = [body, dismiss];
    for (const element of candidates) element.dataset.neoverseGlassOccluder = 'topmost';
    expect(masks(body, candidates, { hitTest: () => [body] })).toMatchObject([
      { left: 256, top: 92, radius: 12 },
    ]);
    expect(masks(dismiss, candidates, { hitTest: () => [dismiss] })).toEqual([]);
  });

  it('uploads a pointer-transparent topmost mask and drops it when hidden', () => {
    const card = addBox('article', cardBox, elevated);
    const overlay = addBox('aside', overlayBox, elevated);
    overlay.style.pointerEvents = 'none';
    overlay.dataset.neoverseGlassOccluder = 'topmost';
    mockDocumentMethod('elementsFromPoint', () => [card]);
    const { gl } = mountScene({ maxDevicePixelRatio: 1 });
    const upload = gl.uniform4fv.mock.calls.find(([location]) => location?.name === 'u_occluders');
    expect(upload?.[1].slice(0, 4)).toEqual(new Float32Array([80, 130, 80, 60]));
    expect(masks(card, [overlay])).toMatchObject([overlayBox]);
    overlay.style.visibility = 'hidden';
    expect(masks(card, [overlay])).toEqual([]);
    expect(masks(overlay, [overlay])).toEqual([]);
  });

  it('keeps a complete scrim mask when the dialog content has a scroll fade', () => {
    const card = addBox('article', cardBox, elevated);
    const scrim = addBox('div', { width: 800, height: 800 });
    scrim.dataset.neoverseGlassOccluder = 'topmost';
    const content = addBox('div', overlayBox);
    content.style.maskImage = 'linear-gradient(black, transparent)';
    mockDocumentMethod('elementsFromPoint', () => [content, scrim, card]);
    const { gl, renderer } = mountScene();
    expect(card.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(gl.uniform1f).toHaveBeenCalledWith(countUniform, 1);
    const upload = gl.uniform4fv.mock.calls.find(([location]) => location?.name === 'u_occluders');
    expect(upload?.[1].slice(0, 4)).toEqual(new Float32Array([0, 0, 800, 800]));
    expect(masks(card, [scrim])).toHaveLength(2);

    setRect(scrim, { width: 350, height: 800 });
    renderer.refresh();
    expect(card.dataset.neoverseGlassEdgePass).toBe('css');
    setRect(scrim, { width: 800, height: 800 });
    scrim.style.borderRadius = '400px';
    renderer.refresh();
    expect(card.dataset.neoverseGlassEdgePass).toBe('css');
  });

  it('returns every detected foreground cover in priority order even beyond the shader budget', () => {
    const card = addBox('article', cardBox);
    const covers = Array.from({ length: 10 }, () =>
      addBox('aside', { left: 200, top: 100, width: 300, height: 100 }),
    );
    const topmost = addBox('aside', overlayBox);
    topmost.dataset.neoverseGlassOccluder = 'topmost';
    mockDocumentMethod('elementsFromPoint', (x, y) =>
      x >= 200 && y < 200 ? [...covers, card] : [card],
    );
    const occluders = masks(card, [topmost]);
    expect(occluders).toHaveLength(11);
    expect(occluders[0]).toMatchObject(overlayBox);
  });

  it('uses all available mask slots then hands only the overfull rim to the browser', async () => {
    const card = addBox('article', { ...cardBox, height: 120 }, elevated);
    const sibling = addBox('article', { left: 540, top: 20 }, elevated);
    const panel = (index: number) => {
      const item = addBox('aside', { left: 120 + index * 38, top: 96, width: 14, height: 20 });
      item.dataset.neoverseGlassOccluder = 'topmost';
      return item;
    };
    const panels = Array.from({ length: 8 }, (_, i) => panel(i));
    mockDocumentMethod('elementsFromPoint', () => [card]);
    const { gl, renderer, frames } = mountScene();
    expect(gl.uniform1f).toHaveBeenCalledWith(countUniform, 8);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_mask_count' }, 8);
    const ninth = panel(8);
    gl.drawArrays.mockClear();
    renderer.refresh();
    expect(card.dataset.neoverseGlassEdgePass).toBe('css');
    expect(sibling.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    await flushMutations();
    frames.flush(16);
    await flushMutations();
    expect(frames.size()).toBe(0);
    expect(card.dataset.neoverseGlassEdgePass).toBe('css');
    ninth.remove();
    panels[0]?.remove();
    gl.drawArrays.mockClear();
    renderer.refresh();
    expect(card.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(gl.uniform1f).toHaveBeenCalledWith(countUniform, 7);
    expect(gl.drawArrays).toHaveBeenCalledTimes(2);
    expect(gl.createProgram).toHaveBeenCalledTimes(1);
  });

  it('never drops rounded ancestor clips to make room for foreground covers', () => {
    const region = addBox('section', cardBox);
    const wrapper = addBox('div', cardBox, '', region);
    for (const parent of [region, wrapper])
      parent.style.cssText = 'overflow: hidden; border-radius: 16px';
    const card = addBox('article', cardBox, elevated, wrapper);
    const covers = Array.from({ length: 7 }, (_, i) => {
      const cover = addBox('aside', { left: 125 + 30 * i, top: 95, width: 12, height: 20 });
      cover.dataset.neoverseGlassOccluder = 'topmost';
      return cover;
    });
    mockDocumentMethod('elementsFromPoint', () => [card]);
    const { gl, renderer } = mountScene();
    expect(card.dataset.neoverseGlassEdgePass).toBe('css');
    expect(gl.drawArrays).not.toHaveBeenCalled();
    covers[0]?.remove();
    renderer.refresh();
    expect(card.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(gl.uniform1f).toHaveBeenCalledWith(countUniform, 6);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_mask_count' }, 8);
  });

  it('keeps the local contour under a non-circular cover or rounded overflow ancestor', async () => {
    const wrapper = addBox('section', cardBox);
    wrapper.style.cssText = 'overflow:hidden; border-radius:50%';
    const card = addBox('article', cardBox, elevated, wrapper);
    mockDocumentMethod('elementsFromPoint', () => [card]);
    const { gl, renderer } = mountScene();
    expect(card.dataset.neoverseGlassEdgePass).toBe('css');
    wrapper.style.borderRadius = '0px';
    const panel = addBox('aside', overlayBox);
    panel.dataset.neoverseGlassOccluder = 'topmost';
    panel.style.borderRadius = '50%';
    renderer.refresh();
    expect(gl.drawArrays).not.toHaveBeenCalled();
    expect(masks(card, [panel])).toMatchObject([{ requiresLocalEdge: true }]);
    panel.style.borderRadius = '8px';
    await flushMutations();
    renderer.refresh();
    expect(card.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(gl.uniform1f).toHaveBeenCalledWith(countUniform, 1);
    expect(gl.drawArrays).toHaveBeenCalled();
  });

  it('keeps simple neighbors on compact WebGL1 when another rim needs three masks', () => {
    const gl = createFakeGl();
    gl.parameters[gl.MAX_FRAGMENT_UNIFORM_VECTORS] = 16;
    installCanvasContext({ webgl: gl });
    const card = addBox('article', { ...cardBox, height: 80 }, elevated);
    const sibling = addBox('article', { left: 550 }, elevated);
    const covers = Array.from({ length: 3 }, (_, i) => {
      const panel = addBox('aside', { ...overlayBox, top: 110 + 20 * i, height: 10 });
      panel.dataset.neoverseGlassOccluder = 'topmost';
      return panel;
    });
    mockDocumentMethod('elementsFromPoint', () => [card]);
    const renderer = createTestRenderer();
    renderer.mount();
    expect(card.dataset.neoverseGlassEdgePass).toBe('css');
    expect(sibling.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
    covers[0]?.remove();
    renderer.refresh();
    expect(card.dataset.neoverseGlassEdgePass).toBeUndefined();
    expect(gl.uniform1f).toHaveBeenCalledWith(countUniform, 2);
    expect(gl.drawArrays).toHaveBeenCalledTimes(3);
  });

  it('does not mask an edge for a Glass candidate painted underneath it', () => {
    const underlay = addBox('aside', overlayBox);
    const card = addBox('article', cardBox);
    mockDocumentMethod('elementsFromPoint', () => [card, underlay]);
    expect(masks(card, [underlay])).toEqual([]);
  });

  it('avoids extra hit tests for candidates away from the surface edge', () => {
    const card = addBox('article', cardBox);
    const inner = addBox('aside', { left: 220, top: 250, width: 60, height: 60 });
    const outside = addBox('aside', { left: 600, top: 100, width: 60, height: 60 });
    const hitTest = vi.fn(() => [card]);
    mockDocumentMethod('elementsFromPoint', hitTest);
    expect(masks(card, [inner, outside])).toEqual([]);
    expect(hitTest).toHaveBeenCalledTimes(5);
  });

  it('masks a pointer-transparent tooltip under a higher panel but not its own branch', () => {
    const host = addBox('div', cardBox);
    host.style.cssText = 'position: relative; z-index: 3';
    const tooltip = addBox('div', cardBox, elevated, host);
    tooltip.style.cssText = 'position: fixed; pointer-events: none; z-index: 100';
    const label = addBox('span', cardBox, '', tooltip);
    const drawer = addBox('aside', { ...cardBox, width: 120 });
    drawer.style.cssText = 'position: fixed; z-index: 4';
    const below = addBox('div', cardBox);
    below.style.cssText = 'position: relative; z-index: 2';
    mockDocumentMethod('elementsFromPoint', () => [drawer, label, host, below, document.body]);
    expect(masks(tooltip)).toMatchObject([{ width: 120 }]);
    drawer.style.opacity = '0';
    expect(masks(tooltip)).toEqual([]);
  });

  it('checks narrow interactive covers between probes on a pointer-transparent surface', () => {
    const tooltip = addBox('div', cardBox, elevated);
    tooltip.style.cssText = 'position: fixed; pointer-events: none; z-index: 2';
    const panel = addBox('aside', overlayBox);
    panel.style.cssText = 'position: fixed; z-index: 3';
    const hitTest = (x: number, y: number) => (x < 160 && y < 190 ? [panel] : []);
    expect(masks(tooltip, [panel], { hitTest })).toMatchObject([overlayBox]);
    panel.style.zIndex = '1';
    expect(masks(tooltip, [panel], { hitTest })).toEqual([]);
    panel.style.zIndex = '4';
    expect(masks(tooltip, [panel], { hitTest: () => [] })).toEqual([]);
  });

  it('skips sample points that miss the surface silhouette entirely', () => {
    const other = addBox('div', { left: 290, top: 100, width: 20, height: 170 });
    const card = addBox('article', { left: 300, top: 100, width: 460, height: 171 });
    mockDocumentMethod('elementsFromPoint', (x) => (x < 310 ? [other] : [card]));
    expect(masks(card)).toEqual([]);
  });

  it.each(['superellipse(1.58496)', 'round', ''])(
    'preserves the painted %s contour and square corners of a scaled non-Glass mask',
    (shape) => {
      const surface = addBox('div', { left: 20, top: 20, width: 200, height: 80 });
      const panel = addBox('aside', { left: 150, top: 10, width: 120, height: 60 });
      panel.dataset.neoverseMaterial = 'solid';
      panel.dataset.neoverseGlassOccluder = 'topmost';
      panel.style.cssText = 'border-radius: 12px 24px 0 0; scale: 1.5';
      const style = window.getComputedStyle(panel);
      const property = style.getPropertyValue.bind(style);
      vi.spyOn(style, 'getPropertyValue').mockImplementation((name) =>
        name === 'corner-shape' ? shape : property(name),
      );
      const occluders = masks(surface, [panel], {
        getStyle: (node) => (node === panel ? style : window.getComputedStyle(node)),
        hitTest: () => [surface],
      });
      expect(occluders[0]).toMatchObject({
        continuous: shape === 'superellipse(1.58496)',
        radii: [36, 0, 0, 18],
        radius: 30,
      });
    },
  );

  it('clamps pill border radii on circular occluders to half the short side', () => {
    const surface = addBox('div', { left: 100, top: 100, width: 220, height: 38 });
    const badge = addBox('button', { left: 304, top: 92, width: 24, height: 24 });
    badge.style.borderRadius = '9999px';
    badge.dataset.neoverseGlassOccluder = 'topmost';
    mockDocumentMethod('elementsFromPoint', () => [badge, surface]);
    const half = expect.closeTo(12, 10);
    expect(masks(surface, [badge])).toMatchObject([
      { radius: 12, radii: [half, half, half, half], continuous: false },
    ]);
  });

  it('masks only the lower edge under a pointer-transparent stacked plate', () => {
    const { carrier, plate } = stackedPlates();
    expect(masks(carrier, [plate])).toMatchObject([{ left: 500 }]);
    expect(masks(plate, [carrier])).toEqual([]);
  });

  it('resolves rotated Glass occluders with their oriented box and inverse basis', () => {
    const { plate } = stackedPlates();
    plate.style.rotate = '-8deg';
    Object.defineProperty(plate, 'offsetWidth', { value: 160 });
    Object.defineProperty(plate, 'offsetHeight', { value: 160 });
    const angle = (-8 * Math.PI) / 180;
    const aabb = Math.abs(160 * Math.cos(angle)) + Math.abs(160 * Math.sin(angle));
    setRect(plate, { left: 520, top: 60, width: aabb, height: aabb });
    const { gl } = mountScene({ maxDevicePixelRatio: 1 });
    const calls = gl.uniform4fv.mock.calls;
    const basis = calls.find(([location]) => location?.name === 'u_occluder_basis')?.[1];
    const rect = calls.find(([location]) => location?.name === 'u_occluders')?.[1];
    expect(basis?.[1]).toBeCloseTo(Math.sin(angle), 3);
    expect(rect?.[2]).toBeCloseTo(160, 0);
    expect(rect?.[3]).toBeCloseTo(160, 0);
  });
});
