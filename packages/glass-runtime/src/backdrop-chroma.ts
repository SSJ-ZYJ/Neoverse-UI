import type { ClipRect } from './overflow-clip.js';
import { type Basis2D, type ContourMask, maxContourMasks, type Radii } from './surface-geometry.js';

export type ChromaSurface = {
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
  opacity: number;
};

export type ChromaViewport = {
  left: number;
  top: number;
  width: number;
  height: number;
};

// The saturation blend targets an absolute channel spread, not a multiplier.
// A midrange target bounds the shift in either direction, even for a nearly
// gray backdrop. Limit each stroke to six 8-bit levels before the WebGL lift.
const chromaSignal = 128;
const maxChromaOpacity = 6 / chromaSignal;
const chromaStart = `rgb(${chromaSignal} 0 0)`;
const chromaEnd = `rgb(${chromaSignal} 0 0 / 0%)`;

// On a dark start the first light frame would otherwise compile both clip
// paths during the reveal. Use the hidden plane, not a viewport-sized draw.
// The first real frame resizes or clears it before it can be composited.
export function prepareChromaStrokes(context: CanvasRenderingContext2D): void {
  context.canvas.width = 64;
  context.canvas.height = 64;
  const gradient = context.createRadialGradient(1, 1, 0, 1, 1, 32);
  gradient.addColorStop(0, chromaStart);
  gradient.addColorStop(1, chromaEnd);
  const path = new Path2D();
  path.roundRect(1, 1, 54, 38, 19);
  for (const offset of [0, 0.5]) {
    context.save();
    context.translate(offset, 0);
    context.beginPath();
    context.rect(0, 0, 56, 40);
    context.clip();
    context.strokeStyle = gradient;
    context.globalAlpha = 0.5;
    context.stroke(path);
    context.restore();
  }
}

// Two symmetric cubics per quarter. The diagonal lies on x^3 + y^3 = 1;
// the two fitted tangent lengths minimize radial error on the half arc.
function continuousRect(
  path: CanvasPath,
  x: number,
  y: number,
  width: number,
  height: number,
  [tr, br, bl, tl]: Radii,
): void {
  const right = x + width;
  const bottom = y + height;
  path.moveTo(x + tl, y);
  for (let i = 0; i < 4; i++) {
    const r = i === 0 ? tr : i === 1 ? br : i === 2 ? bl : tl;
    const cx = i < 2 ? right : x;
    const cy = i === 1 || i === 2 ? bottom : y;
    // Inward vectors along the incoming and outgoing sides of this corner.
    const ax = i === 0 ? -1 : i === 2 ? 1 : 0;
    const ay = i === 1 ? -1 : i === 3 ? 1 : 0;
    const bx = ay;
    const by = -ax;
    path.lineTo(cx + ax * r, cy + ay * r);
    if (r === 0) continue;
    const side = r * (1 - 0.260438);
    const diagonal = r * (1 - 0.793701);
    const tangent = r * 0.209298;
    const mx = cx + (ax + bx) * diagonal;
    const my = cy + (ay + by) * diagonal;
    const dx = (ax - bx) * tangent;
    const dy = (ay - by) * tangent;
    path.bezierCurveTo(cx + ax * side, cy + ay * side, mx + dx, my + dy, mx, my);
    path.bezierCurveTo(mx - dx, my - dy, cx + bx * side, cy + by * side, cx + bx * r, cy + by * r);
  }
  path.closePath();
}

export const paintBackdropChroma = (
  context: CanvasRenderingContext2D,
  style: ChromaSurface,
  viewport: ChromaViewport,
  occluders: readonly ContourMask[],
  gain: number,
): void => {
  const opacity = Math.min(style.opacity * gain, 1) * maxChromaOpacity;
  if (opacity <= 0) return;
  const lineWidth = Math.max(style.edgeWidth, 0.75);
  // Canvas centers the stroke on this path. Magnification must not push its
  // outer half past the rounded contour that the surface paints.
  const inset = Math.max(0.65, lineWidth / 2);
  const width = Math.max(style.width - inset * 2, 0);
  const height = Math.max(style.height - inset * 2, 0);
  if (width === 0 || height === 0) return;
  const [tr, br, bl, tl] = style.radii;
  const radii: Radii = [
    Math.max(tr - inset, 0),
    Math.max(br - inset, 0),
    Math.max(bl - inset, 0),
    Math.max(tl - inset, 0),
  ];
  context.save();
  context.beginPath();
  context.rect(
    style.clipRect.left - viewport.left,
    style.clipRect.top - viewport.top,
    style.clipRect.width,
    style.clipRect.height,
  );
  context.clip();
  const clips = style.clipRect.contours;
  const count = Math.min(maxContourMasks, occluders.length + (clips?.length ?? 0));
  for (let i = 0; i < count; i++) {
    const occluder = occluders[i] ?? clips?.[i - occluders.length];
    if (!occluder) break;
    context.beginPath();
    if (i < occluders.length) context.rect(0, 0, viewport.width, viewport.height);
    let left = occluder.left - viewport.left;
    let top = occluder.top - viewport.top;
    const { width, height, radii, basis, centerX, centerY, rotated } = occluder;
    if (rotated) {
      context.save();
      context.translate(centerX - viewport.left, centerY - viewport.top);
      context.transform(basis[0], basis[1], basis[2], basis[3], 0, 0);
      left = -width / 2;
      top = -height / 2;
    }
    if (occluder.continuous) {
      continuousRect(context, left, top, width, height, radii);
    } else {
      context.roundRect(left, top, width, height, [radii[3], radii[0], radii[1], radii[2]]);
    }
    if (rotated) context.restore();
    context.clip('evenodd');
  }
  let x: number;
  let y: number;
  if (style.rotated) {
    context.translate(style.centerX - viewport.left, style.centerY - viewport.top);
    context.transform(style.basis[0], style.basis[1], style.basis[2], style.basis[3], 0, 0);
    context.translate(-style.width / 2, -style.height / 2);
    x = inset;
    y = inset;
  } else {
    x = style.centerX - style.width / 2 - viewport.left + inset;
    y = style.centerY - style.height / 2 - viewport.top + inset;
  }
  const path = new Path2D();
  if (style.pointer[2] > 0) {
    const [topRight, bottomRight, bottomLeft, topLeft] = radii;
    const right = x + width;
    const bottom = y + height;
    const arrow = x + width / 2 + style.pointer[0];
    const halfArrow = Math.min(style.pointer[1], width / 2);
    path.moveTo(x + topLeft, y);
    path.lineTo(right - topRight, y);
    path.arcTo(right, y, right, y + topRight, topRight);
    path.lineTo(right, bottom - bottomRight);
    path.arcTo(right, bottom, right - bottomRight, bottom, bottomRight);
    path.lineTo(arrow + halfArrow, bottom);
    path.lineTo(arrow, bottom + style.pointer[2]);
    path.lineTo(arrow - halfArrow, bottom);
    path.lineTo(x + bottomLeft, bottom);
    path.arcTo(x, bottom, x, bottom - bottomLeft, bottomLeft);
    path.lineTo(x, y + topLeft);
    path.arcTo(x, y, x + topLeft, y, topLeft);
    path.closePath();
  } else if (style.continuous) {
    continuousRect(path, x, y, width, height, radii);
  } else {
    path.roundRect(x, y, width, height, [radii[3], radii[0], radii[1], radii[2]]);
  }
  // Only the saturation of this signal is used; its hue is never painted.
  context.lineWidth = lineWidth;
  context.globalAlpha = opacity;
  const reach = Math.max(Math.min(width * 0.5, height * 1.25), 16);
  for (let corner = 0; corner < 2; corner += 1) {
    const lowerRight = corner === 1;
    const cx = lowerRight ? x + width : x;
    // The pointer extends the path, not the panel's bottom-right corner.
    const cy = lowerRight ? y + height : y;
    if (!style.rotated) {
      const { left, top, right, bottom } = style.clipRect;
      const worldX = cx + viewport.left;
      const worldY = cy + viewport.top;
      const dx = Math.max(left - worldX, worldX - right, 0);
      const dy = Math.max(top - worldY, worldY - bottom, 0);
      // The gradient is transparent outside its circle. Leave a rasterization
      // margin at the clip boundary and do not submit invisible strokes.
      if (dx * dx + dy * dy > (reach + 1) ** 2) continue;
    }
    const gradient = context.createRadialGradient(cx, cy, 0, cx, cy, reach);
    gradient.addColorStop(0, chromaStart);
    gradient.addColorStop(1, chromaEnd);
    context.strokeStyle = gradient;
    context.stroke(path);
  }
  context.restore();
};
