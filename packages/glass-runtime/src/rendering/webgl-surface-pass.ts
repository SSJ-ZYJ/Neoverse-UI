import { paintBackdropChroma, prepareChromaStrokes } from '../backdrop-chroma.js';
import { createProgram, type GlassGl, getGlassMaskCapacity } from '../gl-program.js';
import type { OverflowClipCache } from '../overflow-clip.js';
import {
  type Mat2,
  maxContourMasks,
  type StyleGetter,
  type SurfaceVisualState,
} from '../surface-geometry.js';
import { getTableOuterRect } from '../table-edges.js';
import { createContourUniforms, type UploadContours } from './contour-uniforms.js';
import {
  collectFrameOccluders,
  type OcclusionCandidate,
  type OcclusionContext,
} from './occlusion.js';
import type { OcclusionCache } from './occlusion-cache.js';
import {
  primaryProperties,
  type SceneColors,
  secondaryProperties,
  surfaceLightness,
  tertiaryProperties,
} from './scene-colors.js';
import { getEdgeScissors, getScissorRect } from './scissors.js';
import { edgeLightProperties, readStyle, resolveColor } from './style-resolution.js';
import {
  type CanvasViewport,
  type DrawingLimits,
  getDrawingLimits,
  intersectsViewport,
} from './viewport.js';

const tableGlassSelector = 'table.ui-table, .neoverse-prose table';
const quadPositions = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);

export type ProgramLocations = {
  position: number;
  viewport: WebGLUniformLocation | null;
  rect: WebGLUniformLocation | null;
  basis: WebGLUniformLocation | null;
  rectSize: WebGLUniformLocation | null;
  pixelRatio: WebGLUniformLocation | null;
  radii: WebGLUniformLocation | null;
  pointer: WebGLUniformLocation | null;
  edgeWidth: WebGLUniformLocation | null;
  softness: WebGLUniformLocation | null;
  opacity: WebGLUniformLocation | null;
  lightSurface: WebGLUniformLocation | null;
  colorDodge: WebGLUniformLocation | null;
  cornerFocus: WebGLUniformLocation | null;
  chroma: WebGLUniformLocation | null;
  gain: WebGLUniformLocation | null;
  tertiary: WebGLUniformLocation | null;
  secondary: WebGLUniformLocation | null;
  primary: WebGLUniformLocation | null;
  edgeLight: WebGLUniformLocation | null;
  carrier: WebGLUniformLocation | null;
};

export interface WebGLPassResources {
  canvas: HTMLCanvasElement;
  gl: GlassGl;
  drawingLimits: DrawingLimits;
  program: WebGLProgram;
  locations: ProgramLocations;
  uploadContours: UploadContours;
  buffer: WebGLBuffer;
  colorProbe: HTMLElement;
}

/** Release an abandoned canvas without interrupting a pending context restore */
export const releaseWebGLContext = (gl: GlassGl): void => {
  if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
};

const getWebGLContext = (
  canvas: HTMLCanvasElement,
): { gl: GlassGl; maskCapacity: number } | undefined => {
  // The edge pass blends 2D quads in draw order and never tests depth.
  const options: WebGLContextAttributes = {
    alpha: true,
    antialias: true,
    depth: false,
    premultipliedAlpha: true,
  };
  let webgl1: WebGLRenderingContext | null;
  try {
    // WebGL2 guarantees highp and at least 224 fragment uniform vectors.
    const webgl2 = canvas.getContext('webgl2', options);
    if (webgl2 !== null) return { gl: webgl2, maskCapacity: maxContourMasks };
    webgl1 = canvas.getContext('webgl', options);
  } catch {
    return undefined;
  }
  if (!webgl1) return undefined;
  const maskCapacity = getGlassMaskCapacity(webgl1);
  if (maskCapacity > 0) return { gl: webgl1, maskCapacity };
  releaseWebGLContext(webgl1);
  return undefined;
};

export const createWebGLPassResources = (
  ownerDocument: Document,
): WebGLPassResources | undefined => {
  const canvas = ownerDocument.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-neoverse-glass-renderer-canvas', 'true');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '2147483646';
  canvas.style.mixBlendMode = 'overlay';

  const context = getWebGLContext(canvas);
  if (!context) return undefined;

  const { gl, maskCapacity } = context;
  const program = createProgram(gl, maskCapacity);
  const buffer = program && gl.createBuffer();
  if (!program || !buffer) {
    if (program) gl.deleteProgram(program);
    releaseWebGLContext(gl);
    return undefined;
  }

  const locations: ProgramLocations = {
    position: gl.getAttribLocation(program, 'a_position'),
    viewport: gl.getUniformLocation(program, 'u_viewport'),
    rect: gl.getUniformLocation(program, 'u_rect'),
    basis: gl.getUniformLocation(program, 'u_basis'),
    rectSize: gl.getUniformLocation(program, 'u_rect_size'),
    pixelRatio: gl.getUniformLocation(program, 'u_pixel_ratio'),
    radii: gl.getUniformLocation(program, 'u_radii'),
    pointer: gl.getUniformLocation(program, 'u_pointer'),
    edgeWidth: gl.getUniformLocation(program, 'u_edge_width'),
    softness: gl.getUniformLocation(program, 'u_softness'),
    opacity: gl.getUniformLocation(program, 'u_opacity'),
    lightSurface: gl.getUniformLocation(program, 'u_light_surface'),
    colorDodge: gl.getUniformLocation(program, 'u_color_dodge'),
    cornerFocus: gl.getUniformLocation(program, 'u_corner_focus'),
    chroma: gl.getUniformLocation(program, 'u_chroma'),
    gain: gl.getUniformLocation(program, 'u_gain'),
    tertiary: gl.getUniformLocation(program, 'u_tertiary'),
    secondary: gl.getUniformLocation(program, 'u_secondary'),
    primary: gl.getUniformLocation(program, 'u_primary'),
    edgeLight: gl.getUniformLocation(program, 'u_edge_light'),
    carrier: gl.getUniformLocation(program, 'u_carrier'),
  };

  const colorProbe = ownerDocument.createElement('span');
  colorProbe.setAttribute('aria-hidden', 'true');
  colorProbe.style.position = 'fixed';
  colorProbe.style.width = '0';
  colorProbe.style.height = '0';
  colorProbe.style.overflow = 'hidden';
  colorProbe.style.visibility = 'hidden';
  colorProbe.style.pointerEvents = 'none';

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, quadPositions, gl.STATIC_DRAW);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const drawingLimits = getDrawingLimits(gl);
  const uploadContours = createContourUniforms(gl, program, maskCapacity);
  return { canvas, gl, drawingLimits, program, locations, buffer, colorProbe, uploadContours };
};

export const createChromaCanvas = (
  ownerDocument: Document,
  view: Window & { CSS?: Pick<typeof CSS, 'supports'> },
): HTMLCanvasElement | undefined => {
  if (
    typeof Path2D !== 'function' ||
    typeof Path2D.prototype.roundRect !== 'function' ||
    !view.CSS?.supports('mix-blend-mode', 'saturation')
  ) {
    // The geometry signal is only safe to paint when the compositor can
    // interpret it as saturation rather than displaying its source color.
    return undefined;
  }
  const canvas = ownerDocument.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('data-neoverse-glass-chroma-canvas', 'true');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.display = 'none';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '2147483646';
  canvas.style.mixBlendMode = 'saturation';
  canvas.width = 0;
  canvas.height = 0;
  view.requestIdleCallback?.(() => {
    // A light frame may already own the buffer, or the renderer may have
    // detached while waiting for idle time. Never resize a live plane.
    if (canvas.width || !canvas.isConnected || ownerDocument.hidden) return;
    const context = getChromaContext(canvas);
    if (context) prepareChromaStrokes(context);
  });
  return canvas;
};

export const getChromaContext = (
  canvas: HTMLCanvasElement,
): CanvasRenderingContext2D | undefined => {
  try {
    const context = canvas.getContext('2d');
    if (context && typeof context.roundRect === 'function') return context;
  } catch {
    // The optional saturation plane must not prevent the WebGL edge pass.
  }
  canvas.remove();
  return undefined;
};

export const syncChromaCanvasVisibility = (
  view: Window | undefined,
  canvas: HTMLCanvasElement | undefined,
  chromaCanvas: HTMLCanvasElement | undefined,
): void => {
  if (!view || !canvas || !chromaCanvas) return;
  const visibility = view.getComputedStyle(canvas).visibility;
  if (chromaCanvas.style.visibility !== visibility) {
    chromaCanvas.style.visibility = visibility;
  }
};

export const removeStaleGlassCanvases = (
  ownerDocument: Document | undefined,
  rendererAttribute: string,
): void => {
  if (!ownerDocument) return;
  const stale = ownerDocument.querySelectorAll<HTMLCanvasElement>(
    '[data-neoverse-glass-renderer-canvas], [data-neoverse-glass-chroma-canvas], [data-neoverse-glass-projection]',
  );
  for (const canvas of stale) canvas.remove();
  if (
    stale.length > 0 &&
    ownerDocument.documentElement.getAttribute(rendererAttribute) === 'webgl'
  ) {
    ownerDocument.documentElement.removeAttribute(rendererAttribute);
  }
};

export interface SurfacePassInput {
  ownerDocument: Document;
  view: Window;
  resources: WebGLPassResources;
  chromaCanvas: HTMLCanvasElement | undefined;
  chromaContext: CanvasRenderingContext2D | undefined;
  elements: readonly HTMLElement[];
  measuredRects: ReadonlyMap<HTMLElement, DOMRect>;
  visibleCandidates: readonly OcclusionCandidate[];
  changedSurfaces: readonly DOMRect[];
  mutationRevision: number;
  viewport: CanvasViewport;
  pixelRatio: number;
  drawingWidth: number;
  drawingHeight: number;
  sceneColors: SceneColors;
  getStyle: StyleGetter;
  occlusionCache: OcclusionCache;
  useLocalEdge: (element: HTMLElement, local: boolean) => boolean;
}

export const drawGlassSurfacesPass = (input: SurfacePassInput, stripHost?: HTMLElement): void => {
  const {
    ownerDocument,
    view,
    resources: { canvas, gl, program, locations, buffer, colorProbe, uploadContours },
    chromaCanvas,
    chromaContext,
    elements,
    measuredRects,
    visibleCandidates,
    changedSurfaces,
    mutationRevision,
    viewport,
    pixelRatio,
    drawingWidth,
    drawingHeight,
    sceneColors: {
      gain,
      edgeLight,
      primary,
      secondary,
      tertiary,
      lightSurface,
      isLight,
      colorDodge,
    },
    getStyle,
    occlusionCache,
    useLocalEdge,
  } = input;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(locations.position);
  gl.vertexAttribPointer(locations.position, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(locations.viewport, viewport.width, viewport.height);
  gl.uniform1f(locations.pixelRatio, pixelRatio);
  gl.uniform1f(locations.gain, gain);
  if (chromaCanvas) {
    if (!chromaCanvas.isConnected && canvas.isConnected) canvas.before(chromaCanvas);
    const display = chromaContext ? 'block' : 'none';
    if (chromaCanvas.style.display !== display) chromaCanvas.style.display = display;
    if (chromaContext) {
      syncChromaCanvasVisibility(view, canvas, chromaCanvas);
      let resized = false;
      if (chromaCanvas.width !== drawingWidth) {
        chromaCanvas.width = drawingWidth;
        resized = true;
      }
      if (chromaCanvas.height !== drawingHeight) {
        chromaCanvas.height = drawingHeight;
        resized = true;
      }
      if (!resized) {
        chromaContext.resetTransform();
        chromaContext.clearRect(0, 0, drawingWidth, drawingHeight);
      }
      chromaContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }
  }

  const blendMode = colorDodge ? 'color-dodge' : 'overlay';
  if (canvas.style.mixBlendMode !== blendMode) canvas.style.mixBlendMode = blendMode;
  gl.uniform1f(locations.colorDodge, colorDodge ? 1 : 0);

  const visualCache = new Map<Element, SurfaceVisualState | null>();
  const matrixCache = new Map<Element, Mat2>();
  const hitTestCache = new Map<string, Element[]>();
  const hitTest = (x: number, y: number): Element[] => {
    const key = `${x},${y}`;
    const cached = hitTestCache.get(key);
    if (cached !== undefined) return cached;
    const stack = ownerDocument.elementsFromPoint?.(x, y) ?? [];
    for (const entry of stack) occlusionCache.covers.add(entry);
    hitTestCache.set(key, stack);
    return stack;
  };
  const occlusionContext: OcclusionContext = {
    hitTest,
    sortedByTop: true,
    getStyle,
    matrixCache,
  };

  gl.enable(gl.SCISSOR_TEST);
  const overflowClips: OverflowClipCache = new Map();
  // The stationary projection wrapper already applies this port's clip and mask.
  if (stripHost) overflowClips.set(stripHost, viewport);
  for (const element of elements) {
    const measuredRect = measuredRects.get(element) ?? element.getBoundingClientRect();
    const rect =
      element.localName === 'table' && element.matches(tableGlassSelector)
        ? getTableOuterRect(element as HTMLTableElement, measuredRect)
        : measuredRect;
    // Skip surfaces outside the drawing plane before reading their style:
    // a document-wide refresh otherwise resolves computed style and the
    // ancestor opacity chain for every offscreen control.
    if (!intersectsViewport(rect, viewport)) continue;
    const style = readStyle(
      element,
      view,
      colorProbe,
      viewport,
      rect,
      getStyle,
      visualCache,
      matrixCache,
      overflowClips,
    );
    if (style === undefined) continue;
    if (style === 'css') {
      useLocalEdge(element, true);
      continue;
    }

    const scissor = getScissorRect(
      style.clipRect,
      viewport,
      pixelRatio,
      drawingWidth,
      drawingHeight,
    );
    if (scissor.width === 0 || scissor.height === 0) continue;

    const occluders = stripHost
      ? []
      : occlusionCache.collect(
          element,
          style.rect,
          changedSurfaces,
          mutationRevision,
          getStyle,
          (onlyTracked, intersection) =>
            collectFrameOccluders(
              element,
              style.rect,
              ownerDocument,
              view,
              visibleCandidates,
              false,
              occlusionContext,
              onlyTracked,
              intersection,
            ),
        );
    if (useLocalEdge(element, !uploadContours(occluders, style.clipRect.contours, viewport)))
      continue;

    const drawHeight = style.height + style.pointer[2];
    const cx =
      style.pointer[2] > 0
        ? style.centerX + style.basis[2] * (style.pointer[2] / 2)
        : style.centerX;
    const cy =
      style.pointer[2] > 0
        ? style.centerY + style.basis[3] * (style.pointer[2] / 2)
        : style.centerY;
    gl.uniform4f(
      locations.rect,
      cx - viewport.left - style.width / 2,
      cy - viewport.top - drawHeight / 2,
      style.width,
      drawHeight,
    );
    gl.uniform2f(locations.rectSize, style.width, style.height);
    gl.uniform4f(locations.basis, ...style.basis);
    const [tr, br, bl, tl] = style.radii;
    const sign = style.continuous ? -1 : 1;
    gl.uniform4f(locations.radii, sign * tr, sign * br, sign * bl, sign * tl);
    gl.uniform3f(locations.pointer, ...style.pointer);
    gl.uniform1f(locations.edgeWidth, style.edgeWidth);
    gl.uniform1f(locations.softness, style.softness);
    gl.uniform1f(locations.opacity, style.opacity);
    const scope = getStyle(element);
    const scheme = surfaceLightness(scope, view, lightSurface);
    const light = scheme === -1 ? isLight : scheme === 1;
    gl.uniform1f(locations.lightSurface, scheme);
    gl.uniform1f(locations.cornerFocus, light ? 0.4 : 0.5);
    gl.uniform1f(locations.chroma, style.chroma);
    gl.uniform3f(locations.carrier, ...style.carrier);
    gl.uniform3f(
      locations.edgeLight,
      ...resolveColor(scope, edgeLightProperties, view, colorProbe, edgeLight),
    );
    gl.uniform3f(
      locations.primary,
      ...resolveColor(scope, primaryProperties, view, colorProbe, primary),
    );
    gl.uniform3f(
      locations.secondary,
      ...resolveColor(scope, secondaryProperties, view, colorProbe, secondary),
    );
    gl.uniform3f(
      locations.tertiary,
      ...resolveColor(scope, tertiaryProperties, view, colorProbe, tertiary),
    );

    // Saturation would exaggerate even a neutral dark backdrop's blue lead.
    if (light && chromaContext) {
      paintBackdropChroma(chromaContext, style, viewport, occluders, gain);
    }
    for (const strip of getEdgeScissors(
      style,
      scissor,
      viewport,
      pixelRatio,
      drawingWidth,
      drawingHeight,
    )) {
      gl.scissor(strip.x, strip.y, strip.width, strip.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  gl.disable(gl.SCISSOR_TEST);
};
