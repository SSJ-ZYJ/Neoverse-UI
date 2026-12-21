import { type ChromeClipEdges, type CornerRadii, createRect } from './image-preview-occlusion.js';

const chromeTrajectorySteps = 8;

export interface ThumbnailFlightTarget {
  rect: DOMRect;
  box: DOMRect;
  clip: DOMRect;
  baseClip: DOMRect;
  radii: CornerRadii;
  baseRadii: CornerRadii;
  edges: ChromeClipEdges;
}

function lerp(start: number, end: number, progress: number): number {
  return start + (end - start) * progress;
}

function cleanPx(value: number): number {
  return Math.abs(value) < 0.001 ? 0 : value;
}

export function hasChromeEdges(edges: ChromeClipEdges): boolean {
  return (
    edges.top !== undefined ||
    edges.right !== undefined ||
    edges.bottom !== undefined ||
    edges.left !== undefined
  );
}

export function previewFrame(
  base: DOMRect,
  box: DOMRect,
  clip: DOMRect,
  radii: CornerRadii,
): Keyframe {
  // Cover the positioned image box, not the visible crop: object-position and
  // chrome can move the clip off center without moving the photograph.
  const scale = Math.max(box.width / base.width, box.height / base.height);
  const extraX = (base.width * scale - box.width) / 2;
  const extraY = (base.height * scale - box.height) / 2;
  const dx = box.left + box.width / 2 - (base.left + base.width / 2);
  const dy = box.top + box.height / 2 - (base.top + base.height / 2);
  const top = cleanPx(Math.max(0, clip.top - box.top + extraY) / scale);
  const right = cleanPx(Math.max(0, box.right - clip.right + extraX) / scale);
  const bottom = cleanPx(Math.max(0, box.bottom - clip.bottom + extraY) / scale);
  const left = cleanPx(Math.max(0, clip.left - box.left + extraX) / scale);
  const tl = cleanPx(radii.topLeft / scale);
  const tr = cleanPx(radii.topRight / scale);
  const br = cleanPx(radii.bottomRight / scale);
  const bl = cleanPx(radii.bottomLeft / scale);
  return {
    transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`,
    clipPath: `inset(${top}px ${right}px ${bottom}px ${left}px round ${tl}px ${tr}px ${br}px ${bl}px)`,
  };
}

/** Clip the stage statically at cleared chrome edges so compositor clip-path teardown cannot bleed over sticky bars. */
export function stageChromeClip(
  stageClip: DOMRect,
  modalBox: DOMRect,
  edges: ChromeClipEdges,
  viewportWidth: number,
  viewportHeight: number,
): string | undefined {
  const hasTop = edges.top !== undefined && modalBox.top >= edges.top - 0.5;
  const hasRight = edges.right !== undefined && modalBox.right <= edges.right + 0.5;
  const hasBottom = edges.bottom !== undefined && modalBox.bottom <= edges.bottom + 0.5;
  const hasLeft = edges.left !== undefined && modalBox.left >= edges.left - 0.5;
  if (!hasTop && !hasRight && !hasBottom && !hasLeft) return undefined;
  const top = cleanPx(
    hasTop ? Math.max(0, (edges.top as number) - stageClip.top) : Math.min(0, -stageClip.top),
  );
  const right = cleanPx(
    hasRight
      ? Math.max(0, stageClip.right - (edges.right as number))
      : Math.min(0, stageClip.right - viewportWidth),
  );
  const bottom = cleanPx(
    hasBottom
      ? Math.max(0, stageClip.bottom - (edges.bottom as number))
      : Math.min(0, stageClip.bottom - viewportHeight),
  );
  const left = cleanPx(
    hasLeft ? Math.max(0, (edges.left as number) - stageClip.left) : Math.min(0, -stageClip.left),
  );
  return `inset(${top}px ${right}px ${bottom}px ${left}px)`;
}

function edgeCrossingOffset(
  startEdge: number,
  endEdge: number,
  boundary: number,
): number | undefined {
  const delta = startEdge - endEdge;
  if (Math.abs(delta) <= 0.5) return undefined;
  const progress = (startEdge - boundary) / delta;
  return progress > 0.01 && progress < 0.99 ? progress : undefined;
}

function collectCrossingOffsets(
  startBox: DOMRect,
  endBox: DOMRect,
  edges: ChromeClipEdges,
): number[] {
  const crossings: number[] = [];
  if (edges.top !== undefined) {
    const value = edgeCrossingOffset(startBox.top, endBox.top, edges.top);
    if (value !== undefined) crossings.push(value);
  }
  if (edges.bottom !== undefined) {
    const value = edgeCrossingOffset(startBox.bottom, endBox.bottom, edges.bottom);
    if (value !== undefined) crossings.push(value);
  }
  if (edges.left !== undefined) {
    const value = edgeCrossingOffset(startBox.left, endBox.left, edges.left);
    if (value !== undefined) crossings.push(value);
  }
  if (edges.right !== undefined) {
    const value = edgeCrossingOffset(startBox.right, endBox.right, edges.right);
    if (value !== undefined) crossings.push(value);
  }
  return crossings;
}

/** Build multi-stop flight keyframes so chrome clipping begins only once the image reaches the bar. */
export function buildChromeKeyframes(
  base: DOMRect,
  target: ThumbnailFlightTarget,
  modalBox: DOMRect,
  modalClip: DOMRect,
  previewRadii: CornerRadii,
  open: boolean,
): Keyframe[] {
  const startBox = open ? target.box : modalBox;
  const endBox = open ? modalBox : target.box;
  const startBaseClip = open ? target.baseClip : modalClip;
  const endBaseClip = open ? modalClip : target.baseClip;
  const startRadii = open ? target.baseRadii : previewRadii;
  const endRadii = open ? previewRadii : target.baseRadii;
  const { edges } = target;

  const crossings = collectCrossingOffsets(startBox, endBox, edges);
  const spanStart = open ? 0 : crossings.length > 0 ? Math.min(...crossings) : 0;
  const spanEnd = open ? (crossings.length > 0 ? Math.max(...crossings) : 1) : 1;
  const rawOffsets = [0, 1, ...crossings];
  for (let step = 1; step < chromeTrajectorySteps; step += 1) {
    rawOffsets.push(lerp(spanStart, spanEnd, step / chromeTrajectorySteps));
  }
  rawOffsets.sort((a, b) => a - b);
  const offsets: number[] = [];
  for (const value of rawOffsets) {
    if (offsets.length === 0 || value - (offsets[offsets.length - 1] ?? 0) > 0.005) {
      offsets.push(value);
    }
  }
  if (offsets[offsets.length - 1] !== 1) offsets.push(1);

  const startCx = startBox.left + startBox.width / 2;
  const startCy = startBox.top + startBox.height / 2;
  const endCx = endBox.left + endBox.width / 2;
  const endCy = endBox.top + endBox.height / 2;
  const startInsetTop = Math.max(0, startBaseClip.top - startBox.top);
  const endInsetTop = Math.max(0, endBaseClip.top - endBox.top);
  const startInsetRight = Math.max(0, startBox.right - startBaseClip.right);
  const endInsetRight = Math.max(0, endBox.right - endBaseClip.right);
  const startInsetBottom = Math.max(0, startBox.bottom - startBaseClip.bottom);
  const endInsetBottom = Math.max(0, endBox.bottom - endBaseClip.bottom);
  const startInsetLeft = Math.max(0, startBaseClip.left - startBox.left);
  const endInsetLeft = Math.max(0, endBaseClip.left - endBox.left);

  return offsets.map((progress) => {
    const width = lerp(startBox.width, endBox.width, progress);
    const height = lerp(startBox.height, endBox.height, progress);
    const box = createRect(
      lerp(startCx, endCx, progress) - width / 2,
      lerp(startCy, endCy, progress) - height / 2,
      width,
      height,
    );
    let clipTop = box.top + lerp(startInsetTop, endInsetTop, progress);
    let clipRight = box.right - lerp(startInsetRight, endInsetRight, progress);
    let clipBottom = box.bottom - lerp(startInsetBottom, endInsetBottom, progress);
    let clipLeft = box.left + lerp(startInsetLeft, endInsetLeft, progress);

    if (edges.top !== undefined) {
      const limit =
        modalBox.top >= edges.top
          ? edges.top
          : open
            ? lerp(edges.top, modalClip.top, progress)
            : lerp(modalClip.top, edges.top, progress);
      clipTop = Math.max(clipTop, limit);
    }
    if (edges.bottom !== undefined) {
      const limit =
        modalBox.bottom <= edges.bottom
          ? edges.bottom
          : open
            ? lerp(edges.bottom, modalClip.bottom, progress)
            : lerp(modalClip.bottom, edges.bottom, progress);
      clipBottom = Math.min(clipBottom, limit);
    }
    if (edges.left !== undefined) {
      const limit =
        modalBox.left >= edges.left
          ? edges.left
          : open
            ? lerp(edges.left, modalClip.left, progress)
            : lerp(modalClip.left, edges.left, progress);
      clipLeft = Math.max(clipLeft, limit);
    }
    if (edges.right !== undefined) {
      const limit =
        modalBox.right <= edges.right
          ? edges.right
          : open
            ? lerp(edges.right, modalClip.right, progress)
            : lerp(modalClip.right, edges.right, progress);
      clipRight = Math.min(clipRight, limit);
    }

    const clip = createRect(clipLeft, clipTop, clipRight - clipLeft, clipBottom - clipTop);
    const radii: CornerRadii = {
      topLeft: lerp(startRadii.topLeft, endRadii.topLeft, progress),
      topRight: lerp(startRadii.topRight, endRadii.topRight, progress),
      bottomRight: lerp(startRadii.bottomRight, endRadii.bottomRight, progress),
      bottomLeft: lerp(startRadii.bottomLeft, endRadii.bottomLeft, progress),
    };
    if (edges.top !== undefined) {
      const cut = Math.max(0, clip.top - box.top);
      if (cut > 0.5) {
        radii.topLeft = Math.max(0, radii.topLeft - cut);
        radii.topRight = Math.max(0, radii.topRight - cut);
      }
    }
    if (edges.bottom !== undefined) {
      const cut = Math.max(0, box.bottom - clip.bottom);
      if (cut > 0.5) {
        radii.bottomLeft = Math.max(0, radii.bottomLeft - cut);
        radii.bottomRight = Math.max(0, radii.bottomRight - cut);
      }
    }
    if (edges.left !== undefined) {
      const cut = Math.max(0, clip.left - box.left);
      if (cut > 0.5) {
        radii.topLeft = Math.max(0, radii.topLeft - cut);
        radii.bottomLeft = Math.max(0, radii.bottomLeft - cut);
      }
    }
    if (edges.right !== undefined) {
      const cut = Math.max(0, box.right - clip.right);
      if (cut > 0.5) {
        radii.topRight = Math.max(0, radii.topRight - cut);
        radii.bottomRight = Math.max(0, radii.bottomRight - cut);
      }
    }
    return { offset: progress, ...previewFrame(base, box, clip, radii) };
  });
}

export interface OccludedOriginMask {
  clipPath: string;
  crossing: number | undefined;
}

/** Resolve the static behind-chrome mask strip and crossing offset for the real thumbnail. */
export function resolveOccludedOriginMask(
  target: ThumbnailFlightTarget,
  modalBox: DOMRect,
  open: boolean,
): OccludedOriginMask | undefined {
  const { rect, edges } = target;
  const startBox = open ? target.box : modalBox;
  const endBox = open ? modalBox : target.box;

  if (edges.top !== undefined && rect.height > 1) {
    const bottomPct = Math.max(0, Math.min(100, ((rect.bottom - edges.top) / rect.height) * 100));
    return {
      clipPath: `inset(0% 0% ${bottomPct}% 0%)`,
      crossing: edgeCrossingOffset(startBox.top, endBox.top, edges.top),
    };
  }
  if (edges.bottom !== undefined && rect.height > 1) {
    const topPct = Math.max(0, Math.min(100, ((edges.bottom - rect.top) / rect.height) * 100));
    return {
      clipPath: `inset(${topPct}% 0% 0% 0%)`,
      crossing: edgeCrossingOffset(startBox.bottom, endBox.bottom, edges.bottom),
    };
  }
  if (edges.left !== undefined && rect.width > 1) {
    const rightPct = Math.max(0, Math.min(100, ((rect.right - edges.left) / rect.width) * 100));
    return {
      clipPath: `inset(0% ${rightPct}% 0% 0%)`,
      crossing: edgeCrossingOffset(startBox.left, endBox.left, edges.left),
    };
  }
  if (edges.right !== undefined && rect.width > 1) {
    const leftPct = Math.max(0, Math.min(100, ((edges.right - rect.left) / rect.width) * 100));
    return {
      clipPath: `inset(0% 0% 0% ${leftPct}%)`,
      crossing: edgeCrossingOffset(startBox.right, endBox.right, edges.right),
    };
  }
  return undefined;
}

/** Fade the behind-chrome strip of the real thumbnail in sync so translucent headers do not pop. */
export function animateOccludedOrigin(
  origin: HTMLImageElement | null | undefined,
  crossing: number | undefined,
  open: boolean,
  duration: number,
  easing: string,
): Animation | undefined {
  if (!origin || typeof origin.animate !== 'function') return undefined;
  const keyframes: Keyframe[] = open
    ? crossing !== undefined
      ? [
          { offset: 0, opacity: 1 },
          { offset: crossing, opacity: 0 },
          { offset: 1, opacity: 0 },
        ]
      : [
          { offset: 0, opacity: 1 },
          { offset: 1, opacity: 0 },
        ]
    : crossing !== undefined
      ? [
          { offset: 0, opacity: 0 },
          { offset: crossing, opacity: 0 },
          { offset: 1, opacity: 1 },
        ]
      : [
          { offset: 0, opacity: 0 },
          { offset: 1, opacity: 1 },
        ];
  return origin.animate(keyframes, {
    duration,
    easing,
    fill: open ? 'none' : 'both',
  });
}
