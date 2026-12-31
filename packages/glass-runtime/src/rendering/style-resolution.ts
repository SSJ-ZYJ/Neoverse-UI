import { type ClipRect, clipSurfaceRect, type OverflowClipCache } from '../overflow-clip.js';
import { type Color, parseColor } from '../style-colors.js';
import {
  type Basis2D,
  getRadii,
  hasContinuousCorners,
  type Mat2,
  parseFirstNumber,
  parsePixels,
  type Radii,
  resolveSurfaceGeometry,
  resolveSurfaceVisualState,
  type StyleGetter,
  type SurfaceVisualState,
} from '../surface-geometry.js';
import type { CanvasViewport } from './viewport.js';

const glassClassNames = [
  'material-glass-subtle',
  'material-glass-elevated',
  'material-glass-immersive',
] as const;
export const materialModeAttribute = 'data-neoverse-material';
const glassPlaneRoleSelector =
  '.material-role-control, .material-role-panel, .material-role-group, .material-role-overlay, .material-role-compact-overlay';
const automaticGlassSelector = [
  glassPlaneRoleSelector,
  '.material-role-field',
  '.material-role-table',
  '.ui-input',
  '.ui-textarea',
  '.ui-select',
  '.ui-select__popover',
  'table.ui-table',
  '.ui-choice__control',
  '.neoverse-prose table',
  '.neoverse-prose blockquote:not(:where(.neoverse-prose blockquote blockquote))',
  '.neoverse-prose pre:not(:where(.neoverse-code-block pre, figure[data-code-block] pre))',
  '.neoverse-code-block',
  '.neoverse-prose figure[data-code-block]',
  '.neoverse-callout',
  '.neoverse-prose .markdown-alert',
  '.neoverse-prose [data-callout]',
  '.ui-disclosure',
  '.neoverse-prose details',
].join(', ');
export const glassSelector = `${glassClassNames.map((name) => `.${name}`).join(', ')}, ${automaticGlassSelector}`;

type GlassVariant = 'subtle' | 'elevated' | 'immersive';

export type GlassStyle = {
  rect: DOMRect;
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  basis: Basis2D;
  rotated: boolean;
  clipRect: ClipRect;
  radii: Radii;
  continuous: boolean;
  pointer: [number, number, number];
  edgeWidth: number;
  softness: number;
  opacity: number;
  chroma: number;
  carrier: Color;
};

const getExplicitVariant = (element: Element): GlassVariant | undefined => {
  const materialClassName = glassClassNames.find((className) =>
    element.classList.contains(className),
  );
  if (materialClassName !== undefined) {
    return materialClassName.replace('material-glass-', '') as GlassVariant;
  }
  return undefined;
};

const getVariant = (element: Element, getStyle: StyleGetter): GlassVariant | undefined => {
  const explicit = getExplicitVariant(element);
  if (explicit !== undefined) return explicit;
  if (!element.matches(automaticGlassSelector)) return undefined;
  // CSS marks the material it actually rendered, including local overrides
  // and scoped roles. It resets this property on nonoptical candidates.
  const tier = getStyle(element).getPropertyValue('--neoverse-glass-tier').trim();
  return tier === 'subtle' || tier === 'elevated' || tier === 'immersive' ? tier : undefined;
};

/** Closed native details can report rectangles for content that never paints. */
export function isHiddenDisclosureContent(element: Element): boolean {
  let closed = element.parentElement?.closest('details:not([open])');
  while (closed) {
    const summary = Array.from(closed.children).find((child) => child.localName === 'summary');
    if (!summary?.contains(element)) return true;
    closed = closed.parentElement?.closest('details:not([open])');
  }
  return false;
}

export const canRenderGlassEdge = (
  element: Element,
  getStyle: StyleGetter,
  ownsLocalEdge = false,
): boolean =>
  !(ownsLocalEdge ? element.parentElement : element)?.closest(
    '[data-neoverse-particle-capture], [data-neoverse-glass-edge-pass="css"]',
  ) &&
  !(ownsLocalEdge && element.hasAttribute('data-neoverse-particle-capture')) &&
  !isHiddenDisclosureContent(element) &&
  getVariant(element, getStyle) !== undefined &&
  !inheritsParentGlassEdge(element, getStyle);

const inheritsParentGlassEdge = (element: Element, getStyle: StyleGetter): boolean => {
  // An independent Aurora Glass surface owns its own refractive silhouette, even
  // when the layout around it is also Aurora Glass. In particular, Playground's
  // Aurora Glass specimen cards and standalone segmented controls must keep the
  // WebGL outer edge unless they explicitly opt into inherited nesting.
  if (element.getAttribute('data-neoverse-glass-nesting') !== 'inherit') {
    return false;
  }

  let ancestor = element.parentElement;
  while (ancestor !== null) {
    if (
      getExplicitVariant(ancestor) !== undefined ||
      (ancestor.matches(glassPlaneRoleSelector) && getVariant(ancestor, getStyle) !== undefined)
    ) {
      return true;
    }
    ancestor = ancestor.parentElement;
  }

  return false;
};

export const edgeLightProperties = ['--neoverse-color-edge-light', '--edge-light'] as const;
const carrierProperties = ['--neoverse-material-edge-refraction-carrier', ...edgeLightProperties];
const defaultCarrier: Color = [1, 1, 1];

export const firstPropertyValue = (
  style: CSSStyleDeclaration,
  properties: readonly string[],
): string | undefined => {
  for (const property of properties) {
    const value = style.getPropertyValue(property).trim();
    if (value !== '') {
      return value;
    }
  }

  return undefined;
};

const systemSchemes = new WeakMap<Document, MediaQueryList>();

// A computed "light dark" list can stay identical when the used scheme changes.
export const colorSchemeKey = (scheme: string, view: Window): string => {
  if (!scheme.includes('light') || !scheme.includes('dark')) return scheme;
  let media = systemSchemes.get(view.document);
  if (!media) {
    media = view.matchMedia('(prefers-color-scheme: dark)');
    systemSchemes.set(view.document, media);
  }
  return media.matches ? `${scheme}:dark` : `${scheme}:light`;
};

const probeColor = (
  value: string,
  scheme: string,
  view: Window,
  probe: HTMLElement,
): Color | undefined => {
  const style = probe.style;
  const previous = style.cssText;
  try {
    // Rejected declarations leave the previous inline color intact. Never
    // accept that stale value (or an inherited body color) as the candidate.
    style.removeProperty('color');
    style.setProperty('color-scheme', scheme || 'normal', 'important');
    style.setProperty('color', value, 'important');
    return style.color ? parseColor(view.getComputedStyle(probe).color) : undefined;
  } finally {
    style.cssText = previous;
  }
};

const colorResolutionCache = new WeakMap<Document, Map<string, Color | null>>();

export const resolveColor = (
  sourceStyle: CSSStyleDeclaration,
  properties: readonly string[],
  view: Window,
  probe: HTMLElement,
  fallback: Color,
): Color => {
  // Computed custom properties already contain their scoped var() substitutions.
  // Probe only expressions that still need the browser, such as light-dark().
  for (const property of properties) {
    const value = sourceStyle.getPropertyValue(property).trim();
    if (!value) continue;
    let cache = colorResolutionCache.get(probe.ownerDocument);
    if (!cache) {
      cache = new Map();
      colorResolutionCache.set(probe.ownerDocument, cache);
    }
    const scheme = sourceStyle.colorScheme;
    const key = `${colorSchemeKey(scheme, view)}\0${value}`;
    let color = cache.get(key);
    if (color === undefined) {
      color = parseColor(value) ?? probeColor(value, scheme, view, probe) ?? null;
      if (cache.size >= 512) cache.clear();
      cache.set(key, color);
    }
    if (color) return color;
  }
  return fallback;
};

const getDefaultEdgeValues = (
  variant: GlassVariant,
): {
  width: number;
  softness: number;
  opacity: number;
} => {
  if (variant === 'immersive') {
    return { width: 1.5, softness: 5, opacity: 0.54 };
  }

  if (variant === 'elevated') {
    return { width: 1.25, softness: 4, opacity: 0.5 };
  }

  return { width: 1, softness: 3, opacity: 0.46 };
};

export const readStyle = (
  element: HTMLElement,
  view: Window,
  colorProbe: HTMLElement,
  viewport: CanvasViewport,
  rect: DOMRect,
  getStyle: StyleGetter,
  visualCache: Map<Element, SurfaceVisualState | null>,
  matrixCache: Map<Element, Mat2>,
  overflowClips: OverflowClipCache,
): GlassStyle | 'css' | undefined => {
  const style = getStyle(element);
  if (
    rect.width <= 0 ||
    rect.height <= 0 ||
    rect.right <= viewport.left ||
    rect.bottom <= viewport.top ||
    rect.left >= viewport.right ||
    rect.top >= viewport.bottom ||
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    style.opacity === '0'
  ) {
    return undefined;
  }

  // The shared canvas is outside the surface's DOM subtree, so it must
  // explicitly reproduce opacity and blur applied to the surface and its ancestors.
  const visual = resolveSurfaceVisualState(element, getStyle, visualCache, style);
  if (visual === undefined || visual.opacity === 0) return undefined;

  const geometry = resolveSurfaceGeometry(element, rect, getStyle, matrixCache);
  const radii = getRadii(style, geometry.scaleX, geometry.scaleY, geometry.width, geometry.height);
  if (!radii) return 'css';
  const surfaceScale = Math.min(geometry.scaleX, geometry.scaleY);
  const pointer: GlassStyle['pointer'] = [0, 0, 0];
  if (element.hasAttribute('data-neoverse-tooltip-surface') && style.overflow === 'visible') {
    const arrow = view.getComputedStyle(element, '::after');
    const arrowWidth = parsePixels(arrow.width, 0) * surfaceScale;
    const arrowHeight = parsePixels(arrow.height, 0) * surfaceScale;
    if (arrow.display !== 'none' && arrowWidth > 0 && arrowHeight > 0) {
      // Read resolved pseudo-element geometry so custom pointer positions and
      // ancestor zoom keep the CSS fill and refractive contour aligned.
      const layoutWidth =
        element.offsetWidth > 0 ? element.offsetWidth : geometry.width / surfaceScale;
      pointer[0] =
        (parsePixels(arrow.left, layoutWidth / 2) + parsePixels(style.borderLeftWidth, 0)) *
          surfaceScale -
        geometry.width / 2;
      pointer[1] = arrowWidth / 2;
      pointer[2] = arrowHeight;
    }
  }
  const variant = getVariant(element, getStyle) ?? 'subtle';
  const defaults = getDefaultEdgeValues(variant);
  const edgeWidth =
    Math.max(
      parsePixels(
        firstPropertyValue(style, ['--neoverse-material-edge-refraction-width']) ?? '',
        defaults.width,
      ),
      0.5,
    ) * surfaceScale;
  const softness =
    Math.max(
      parsePixels(
        firstPropertyValue(style, ['--neoverse-material-edge-refraction-softness']) ?? '',
        defaults.softness,
      ),
      1,
    ) * surfaceScale;
  const opacity = Math.min(
    Math.max(
      parseFirstNumber(
        firstPropertyValue(style, ['--neoverse-material-edge-refraction-opacity']) ?? '',
        defaults.opacity,
      ),
      0,
    ),
    1,
  );
  const blurFade = visual.blur > 0 ? 1 / (1 + visual.blur * 0.5) : 1;
  const carrierColor = resolveColor(style, carrierProperties, view, colorProbe, defaultCarrier);

  return {
    rect,
    centerX: geometry.centerX,
    centerY: geometry.centerY,
    width: geometry.width,
    height: geometry.height,
    basis: geometry.basis,
    rotated: geometry.rotated,
    clipRect: clipSurfaceRect(
      element,
      rect,
      pointer[2],
      view,
      overflowClips,
      getStyle,
      matrixCache,
    ),
    radii,
    continuous: pointer[2] === 0 && hasContinuousCorners(style),
    pointer,
    edgeWidth,
    softness,
    opacity: opacity * visual.opacity * blurFade,
    chroma: Math.min(
      Math.max(
        parseFirstNumber(
          firstPropertyValue(style, ['--neoverse-material-edge-refraction-chroma']) ?? '',
          1,
        ),
        0,
      ),
      1,
    ),
    carrier: carrierColor,
  };
};
