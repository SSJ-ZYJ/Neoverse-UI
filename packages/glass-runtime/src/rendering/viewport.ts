import type { GlassGl } from '../gl-program.js';

// Allow native 3x phone pixels without tripling a large desktop framebuffer.
const highDensityPixelBudget = 4 * 1024 * 1024;

export type CanvasViewport = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};

export interface DrawingLimits {
  width: number;
  height: number;
}

/** Query driver limits once per context, never on a scroll frame */
export function getDrawingLimits(gl: GlassGl): DrawingLimits {
  const viewport: { 0: number; 1: number } = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  const size: number = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
  return { width: Math.min(viewport[0], size), height: Math.min(viewport[1], size) };
}

export const resolveDevicePixelRatio = (
  view: Window,
  maximum: number | undefined,
  viewport: CanvasViewport,
  limits: DrawingLimits,
): number => {
  const candidate = view.devicePixelRatio;
  const ratio = Number.isFinite(candidate) ? Math.max(candidate, 1) : 1;
  const dense = Math.min(ratio, 3);
  const cap =
    maximum !== undefined && Number.isFinite(maximum)
      ? Math.max(maximum, 1)
      : viewport.width * viewport.height * dense * dense <= highDensityPixelBudget
        ? dense
        : 2;
  // Keep CSS geometry, scissor coordinates and both canvas passes at one scale.
  return Math.min(ratio, cap, limits.width / viewport.width, limits.height / viewport.height);
};

export const getCanvasViewport = (
  canvas: HTMLCanvasElement,
  ownerDocument: Document,
  view: Window,
): CanvasViewport => {
  const canvasRect = canvas.getBoundingClientRect();
  const documentElement = ownerDocument.documentElement;
  const documentPlane = canvas.parentElement === ownerDocument.body;
  const viewportWidth = documentElement.clientWidth || view.innerWidth;
  const viewportHeight = documentElement.clientHeight || view.innerHeight;
  const width = Math.max(
    Math.min(
      canvasRect.width || canvas.clientWidth || viewportWidth,
      documentPlane ? viewportWidth : Infinity,
    ),
    1,
  );
  const height = Math.max(
    Math.min(
      canvasRect.height || canvas.clientHeight || viewportHeight,
      documentPlane ? viewportHeight : Infinity,
    ),
    1,
  );
  const left = Number.isFinite(canvasRect.left) ? canvasRect.left : 0;
  const top = Number.isFinite(canvasRect.top) ? canvasRect.top : 0;

  return {
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
  };
};

export const intersectsViewport = (rect: CanvasViewport, viewport: CanvasViewport): boolean =>
  rect.width > 0 &&
  rect.height > 0 &&
  rect.right > viewport.left &&
  rect.bottom > viewport.top &&
  rect.left < viewport.right &&
  rect.top < viewport.bottom;

export const syncCanvasDrawingSize = (
  canvas: HTMLCanvasElement,
  viewport: CanvasViewport,
  pixelRatio: number,
): { drawingWidth: number; drawingHeight: number } => {
  const drawingWidth = Math.max(Math.round(viewport.width * pixelRatio), 1);
  const drawingHeight = Math.max(Math.round(viewport.height * pixelRatio), 1);
  if (canvas.width !== drawingWidth) canvas.width = drawingWidth;
  if (canvas.height !== drawingHeight) canvas.height = drawingHeight;
  return { drawingWidth, drawingHeight };
};
