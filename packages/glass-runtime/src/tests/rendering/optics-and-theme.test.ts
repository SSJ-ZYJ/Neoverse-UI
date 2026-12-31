import { describe, expect, it, vi } from 'vitest';
import { paintBackdropChroma } from '../../backdrop-chroma';
import { SceneColorCache } from '../../rendering/scene-colors';
import {
  addBox,
  glassCanvas,
  mountScene,
  registerGlassRendererSuiteHooks,
} from '../runtime.test-support';

const elevated = 'material-glass-elevated';
const buttonClass = 'ui-button material-glass-subtle';

describe('Glass renderer optics and theme profiles', () => {
  registerGlassRendererSuiteHooks();

  it('keeps both saturation catches balanced and inside a magnified rounded control', () => {
    const strengths: number[] = [];
    const roundRect =
      vi.fn<(x: number, y: number, width: number, height: number, radii: number[]) => void>();
    vi.stubGlobal(
      'Path2D',
      class {
        roundRect = roundRect;
      },
    );
    const context = {
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      rect: vi.fn(),
      clip: vi.fn(),
      globalAlpha: 1,
      stroke() {
        strengths.push(this.globalAlpha);
      },
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
      lineWidth: 0,
    };
    try {
      paintBackdropChroma(
        context as unknown as CanvasRenderingContext2D,
        {
          centerX: 240,
          centerY: 104,
          width: 400,
          height: 128,
          basis: [1, 0, 0, 1],
          rotated: false,
          clipRect: { left: 40, top: 40, right: 440, bottom: 168, width: 400, height: 128 },
          radii: [32, 32, 32, 32],
          continuous: false,
          pointer: [0, 0, 0],
          edgeWidth: 4,
          opacity: 0.4,
        },
        { left: 0, top: 0, width: 960, height: 600 },
        [],
        1,
      );
    } finally {
      vi.unstubAllGlobals();
    }
    const [left, top, , , radii] = roundRect.mock.calls[0] ?? [];
    const topLeft = radii?.[0];
    if (left === undefined || top === undefined || topLeft === undefined) {
      throw new Error('Missing rounded saturation stroke');
    }
    const outerStrokeRadius = topLeft + context.lineWidth / 2;
    expect(left + topLeft).toBeCloseTo(72);
    expect(top + topLeft).toBeCloseTo(72);
    expect(outerStrokeRadius).toBeLessThanOrEqual(32);
    expect(strengths[0]).toBeGreaterThan(0);
    expect(strengths[1]).toBe(strengths[0]);
  });

  it('applies a consumer edge gain and refreshes it on the same canvas', () => {
    addBox('div', { width: 100, height: 60 }, elevated);
    const root = document.documentElement.style;
    root.colorScheme = 'light';
    root.setProperty('--neoverse-material-edge-refraction-gain', '2.5');
    const { gl, renderer } = mountScene();
    const canvas = glassCanvas();
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_gain' }, 2.5);
    root.colorScheme = 'dark';
    root.setProperty('--neoverse-material-edge-refraction-gain', '1');
    gl.uniform1f.mockClear();
    renderer.refresh();
    expect(glassCanvas()).toBe(canvas);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_gain' }, 1);
  });

  it('keeps tier blur and the shared canvas when the palette changes', () => {
    const card = addBox('article', { width: 120, height: 80 }, elevated);
    card.style.backdropFilter = 'blur(18px) saturate(145%)';
    document.documentElement.style.colorScheme = 'light';
    const { gl, renderer } = mountScene();
    const canvas = glassCanvas();
    for (const theme of ['dark', 'light']) {
      document.documentElement.style.colorScheme = theme;
      gl.uniform1f.mockClear();
      renderer.refresh();
      expect(gl.uniform1f).toHaveBeenCalledWith(
        { name: 'u_light_surface' },
        theme === 'light' ? 1 : 0,
      );
      expect(glassCanvas()).toBe(canvas);
      expect(card.style.backdropFilter).toBe('blur(18px) saturate(145%)');
      expect(card.children).toHaveLength(0);
    }
    expect(gl.drawArrays).toHaveBeenCalledTimes(3);
    expect(gl.createProgram).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[data-neoverse-glass-native-defs]')).toBeNull();
  });

  it('keeps the backdrop lift when the system color scheme changes', () => {
    const css = window.CSS;
    vi.spyOn(css, 'supports').mockImplementation(
      (...args: string[]) => args[0] === 'mix-blend-mode' && args[1] === 'color-dodge',
    );
    vi.spyOn(window, 'CSS', 'get').mockReturnValue(css);
    const systemScheme = new EventTarget();
    const removeListener = vi.spyOn(systemScheme, 'removeEventListener');
    const originalMatchMedia = window.matchMedia.bind(window);
    const originalGetComputedStyle = window.getComputedStyle.bind(window);
    let computedScheme = 'light';
    vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
      query === '(prefers-color-scheme: dark)'
        ? (systemScheme as MediaQueryList)
        : originalMatchMedia(query),
    );
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = originalGetComputedStyle(element, pseudo);
      if (element !== document.documentElement) return style;
      return new Proxy(style, {
        get(target, property) {
          if (property === 'colorScheme') return computedScheme;
          const value = Reflect.get(target, property, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
    });
    addBox('article', {}, elevated);
    const { gl, frames, renderer } = mountScene();
    const canvas = glassCanvas();
    expect(canvas.style.mixBlendMode).toBe('color-dodge');
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_light_surface' }, 1);

    // A media-query change updates computed CSS without mutating the DOM.
    computedScheme = 'dark';
    systemScheme.dispatchEvent(new Event('change'));
    frames.flush(1000);
    expect(canvas.style.mixBlendMode).toBe('color-dodge');
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_light_surface' }, 0);
    renderer.destroy();
    expect(removeListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('uses the established luminance fallback when no color scheme is declared', () => {
    addBox('article', {}, elevated);
    const root = document.documentElement.style;
    root.setProperty('--neoverse-color-edge-light', 'rgb(255 255 255)');
    const { gl, renderer } = mountScene();
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_corner_focus' }, 0.4);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_light_surface' }, -1);
    root.setProperty('--neoverse-color-edge-light', 'rgb(0 0 0)');
    renderer.refresh();
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_corner_focus' }, 0.5);
  });

  it.each(['button', 'card'])(
    'keeps a continuous light contour and moderate dark corner focus on a %s',
    (kind) => {
      if (kind === 'button') addBox('button', { width: 100, height: 32 }, buttonClass);
      else addBox('article', { width: 300, height: 180 }, elevated);
      document.documentElement.style.colorScheme = 'light';
      const { gl, renderer } = mountScene();
      expect(gl.drawArrays).toHaveBeenCalledTimes(1);
      expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_corner_focus' }, 0.4);
      document.documentElement.style.colorScheme = 'dark';
      renderer.refresh();
      expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_corner_focus' }, 0.5);
    },
  );

  it('keeps dark chroma independent of brighter edge opacity and ancestor opacity', () => {
    const parent = document.createElement('section');
    parent.style.opacity = '0.5';
    document.body.append(parent);
    const card = addBox('article', { width: 100, height: 60 }, elevated, parent);
    card.style.setProperty('--neoverse-material-edge-refraction-opacity', '0.54');
    card.style.setProperty('--neoverse-material-edge-refraction-chroma', '0.12');
    document.documentElement.style.colorScheme = 'dark';
    const { gl, renderer } = mountScene();
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_opacity' }, 0.27);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_chroma' }, 0.12);
    card.style.setProperty('--neoverse-material-edge-refraction-opacity', '0.8');
    gl.uniform1f.mockClear();
    renderer.refresh();
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_opacity' }, 0.4);
    expect(gl.uniform1f).toHaveBeenCalledWith({ name: 'u_chroma' }, 0.12);
  });

  it('allows an explicitly opted-in button to use the shared WebGL edge pass', () => {
    const button = addBox('button', { width: 100, height: 32 }, buttonClass);
    button.dataset.neoverseGlassEdgePassActive = 'webgl';
    const { gl } = mountScene();
    expect(gl.drawArrays).toHaveBeenCalledTimes(1);
  });

  it('sends modern consumer colors to the edge, accent and carrier uniforms', () => {
    const root = document.documentElement.style;
    root.setProperty('--neoverse-color-edge-light', 'hsl(120 100% 50% / 50%)');
    root.setProperty('--neoverse-color-accent-primary', 'color(display-p3 1 0 0 / 0.75)');
    const glass = addBox('article', {}, elevated);
    glass.style.setProperty('--neoverse-material-edge-refraction-carrier', 'oklch(50% 0 0)');
    try {
      const { gl } = mountScene();
      expect(gl.uniform3f).toHaveBeenCalledWith({ name: 'u_edge_light' }, 0, 0.5, 0);
      expect(gl.uniform3f).toHaveBeenCalledWith({ name: 'u_primary' }, 0.75, 0, 0);
      const grey = expect.closeTo(0.38857, 4);
      expect(gl.uniform3f).toHaveBeenCalledWith({ name: 'u_carrier' }, grey, grey, grey);
    } finally {
      root.removeProperty('--neoverse-color-accent-primary');
    }
  });

  it('honors scoped edge and accent tokens on a light card alongside a dark card', () => {
    document.documentElement.style.colorScheme = 'dark';
    const group = addBox('section', {});
    const light = addBox('article', {}, elevated, group);
    light.style.colorScheme = 'light';
    light.style.setProperty('--neoverse-color-edge-light', 'hsl(0 100% 50%)');
    light.style.setProperty('--neoverse-color-accent-primary', 'color(display-p3 0 1 0)');
    const dark = addBox('article', { top: 200 }, elevated);
    dark.style.setProperty('--neoverse-color-edge-light', '#0000ff');
    dark.style.setProperty('--neoverse-color-accent-primary', '#ffff00');
    const { gl } = mountScene();
    const colors = (name: string) =>
      gl.uniform3f.mock.calls
        .filter(([location]) => location.name === name)
        .map(([, ...color]) => color);
    expect(colors('u_primary')).toEqual([
      [0, 1, 0],
      [1, 1, 0],
    ]);
    expect(colors('u_edge_light')).toEqual([
      [1, 0, 0],
      [0, 0, 1],
    ]);
    expect(
      gl.uniform1f.mock.calls.filter(([location]) => location.name === 'u_light_surface'),
    ).toEqual([
      [{ name: 'u_light_surface' }, 1],
      [{ name: 'u_light_surface' }, 0],
    ]);
  });

  it('resolves light-dark edge and carrier tokens in the surface scheme, not the root scheme', () => {
    const token = 'light-dark(#ff0000, #0000ff)';
    document.documentElement.style.colorScheme = 'light';
    const surface = addBox('article', {}, elevated);
    const { gl, renderer } = mountScene();
    const probe = document.querySelector<HTMLElement>('span[aria-hidden="true"]');
    if (!probe) throw new Error('Missing mounted color probe');
    // happy-dom leaves light-dark() unevaluated. Model just the native
    // branch selection, using the actual scheme supplied to the CSS engine.
    const setProperty = probe.style.setProperty.bind(probe.style);
    vi.spyOn(probe.style, 'setProperty').mockImplementation((property, value, priority) => {
      if (property === 'color' && value === token) {
        const dark = probe.style.getPropertyValue('color-scheme') === 'dark';
        setProperty(property, dark ? '#0000ff' : '#ff0000', priority);
      } else {
        setProperty(property, value, priority);
      }
    });
    surface.style.setProperty('--neoverse-material-edge-refraction-carrier', token);
    surface.style.setProperty('--neoverse-color-edge-light', token);
    surface.style.colorScheme = 'dark';
    renderer.refresh();
    expect(gl.uniform3f).toHaveBeenCalledWith({ name: 'u_carrier' }, 0, 0, 1);
    expect(gl.uniform3f).toHaveBeenCalledWith({ name: 'u_edge_light' }, 0, 0, 1);
    surface.style.colorScheme = 'light';
    gl.uniform3f.mockClear();
    renderer.refresh();
    expect(gl.uniform3f).toHaveBeenCalledWith({ name: 'u_carrier' }, 1, 0, 0);
    expect(gl.uniform3f).toHaveBeenCalledWith({ name: 'u_edge_light' }, 1, 0, 0);
  });

  it('isolates computed colors by document and the used scheme of a light dark list', () => {
    const source = document.createElement('article').style;
    source.colorScheme = 'light dark';
    source.setProperty('--neoverse-color-edge-light', 'currentColor');
    const main = document.createElement('span');
    const other = document.implementation.createHTMLDocument().createElement('span');
    const media = { matches: false };
    vi.spyOn(window, 'matchMedia').mockReturnValue(media as MediaQueryList);
    const computed = document.createElement('span').style;
    vi.spyOn(window, 'getComputedStyle').mockImplementation((probe) => {
      computed.color = probe === other ? '#ff0000' : media.matches ? '#cccccc' : '#000000';
      return computed;
    });
    const cache = new SceneColorCache();
    expect(cache.resolve(source, window, main).edgeLight).toEqual([0, 0, 0]);
    media.matches = true;
    expect(cache.resolve(source, window, main).edgeLight).toEqual([0.8, 0.8, 0.8]);
    expect(cache.resolve(source, window, other).edgeLight).toEqual([1, 0, 0]);
  });

  it('ignores rejected declarations and tracks changes to the scoped edge alias', () => {
    const root = document.createElement('div').style;
    const probe = document.createElement('span');
    probe.style.setProperty('color', '#ff0000', 'important');
    probe.style.colorScheme = 'dark';
    document.body.append(probe);
    const cache = new SceneColorCache();
    root.colorScheme = 'light';
    root.setProperty('--neoverse-color-edge-light', 'not-a-color');
    root.setProperty('--edge-light', '#0000ff');
    expect(cache.resolve(root, window, probe).edgeLight).toEqual([0, 0, 1]);
    root.removeProperty('--edge-light');
    expect(cache.resolve(root, window, probe).edgeLight).toEqual([1, 1, 1]);
    expect(probe.style.colorScheme).toBe('dark');
    expect(probe.style.getPropertyPriority('color')).toBe('important');
    expect(probe.style.color).toBe('#ff0000');
  });

  it('resolves the released color response without losing translucent token strength', () => {
    document.documentElement.style.setProperty(
      '--neoverse-color-edge-light',
      'rgb(255 255 255 / 13%)',
    );
    const glass = addBox('article', { width: 100, height: 60 }, elevated);
    glass.style.setProperty(
      '--neoverse-material-edge-refraction-carrier',
      'rgb(255 255 255 / 6.47%)',
    );
    const { gl } = mountScene();
    expect(gl.uniform3f).toHaveBeenCalledWith({ name: 'u_edge_light' }, 0.13, 0.13, 0.13);
    expect(gl.uniform3f).toHaveBeenCalledWith({ name: 'u_carrier' }, 0.0647, 0.0647, 0.0647);
  });
});
