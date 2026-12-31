import type { Color } from '../style-colors.js';
import { parseFirstNumber } from '../surface-geometry.js';
import { colorSchemeKey, edgeLightProperties, resolveColor } from './style-resolution.js';

export const primaryProperties = ['--neoverse-color-accent-primary', '--accent-primary'] as const;
export const secondaryProperties = [
  '--neoverse-color-accent-secondary',
  '--accent-secondary',
] as const;
export const tertiaryProperties = [
  '--neoverse-color-accent-tertiary',
  '--accent-tertiary',
] as const;
const sceneProperties = [
  ...edgeLightProperties,
  ...primaryProperties,
  ...secondaryProperties,
  ...tertiaryProperties,
  '--neoverse-material-edge-refraction-gain',
];

export interface SceneColors {
  gain: number;
  edgeLight: Color;
  primary: Color;
  secondary: Color;
  tertiary: Color;
  lightSurface: number;
  isLight: boolean;
  colorDodge: boolean;
}

export interface SceneColorWindow {
  CSS?: Pick<typeof CSS, 'supports'>;
  getComputedStyle: Window['getComputedStyle'];
}

/** FNV-1a accumulation keeps frame and color signatures allocation-free. */
export const mixSignature = (hash: number, value: number): number => {
  const next = hash ^ (Math.round(value * 100) | 0);
  return Math.imul(next, 16777619);
};

export const mixSignatureText = (hash: number, value: string): number => {
  let next = hash;
  for (let index = 0; index < value.length; index += 1) {
    next ^= value.charCodeAt(index);
    next = Math.imul(next, 16777619);
  }
  return next;
};

/** A scheme list selects the browser preference; an unspecified scheme inherits the scene. */
export function surfaceLightness(
  style: CSSStyleDeclaration,
  view: Window,
  fallback: number,
): number {
  const scheme = colorSchemeKey(style.colorScheme, view);
  if (scheme.endsWith('light') || scheme === 'light only') return 1;
  if (scheme.endsWith('dark') || scheme === 'dark only') return 0;
  return fallback;
}

/** Resolve the scene palette once per document and root token signature. */
export class SceneColorCache {
  private document: Document | undefined;
  private signature = 0;
  private cached: SceneColors | undefined;

  public invalidate(): void {
    this.document = undefined;
    this.signature = 0;
    this.cached = undefined;
  }

  public resolve(
    rootStyle: CSSStyleDeclaration,
    view: Window & SceneColorWindow,
    probe: HTMLElement,
  ): SceneColors {
    let hash = mixSignatureText(2166136261, colorSchemeKey(rootStyle.colorScheme, view));
    for (const property of sceneProperties) {
      const value = rootStyle.getPropertyValue(property);
      hash = mixSignatureText(mixSignature(hash, value.length), value);
    }
    if (this.cached && this.document === probe.ownerDocument && this.signature === hash) {
      return this.cached;
    }

    const gain = Math.max(
      parseFirstNumber(rootStyle.getPropertyValue('--neoverse-material-edge-refraction-gain'), 1),
      0,
    );
    const edgeLight = resolveColor(rootStyle, edgeLightProperties, view, probe, [1, 1, 1]);
    const lightSurface = surfaceLightness(rootStyle, view, -1);
    // Match the shader's smoothstep(0.55, 0.88, luminance) > 0.5 fallback
    // when a consumer has not declared a color scheme.
    const lightLuminance = edgeLight[0] * 0.2126 + edgeLight[1] * 0.7152 + edgeLight[2] * 0.0722;
    const isLight = lightSurface === 1 || (lightSurface === -1 && lightLuminance > 0.715);
    const primary = resolveColor(rootStyle, primaryProperties, view, probe, [0.45, 0.73, 0.9]);
    const secondary = resolveColor(rootStyle, secondaryProperties, view, probe, [0.3, 0.85, 0.7]);
    const tertiary = resolveColor(rootStyle, tertiaryProperties, view, probe, [0.48, 0.43, 0.9]);
    const colors: SceneColors = {
      gain,
      edgeLight,
      primary,
      secondary,
      tertiary,
      lightSurface,
      isLight,
      colorDodge: view.CSS?.supports('mix-blend-mode', 'color-dodge') === true,
    };
    this.document = probe.ownerDocument;
    this.signature = hash;
    this.cached = colors;
    return colors;
  }
}
