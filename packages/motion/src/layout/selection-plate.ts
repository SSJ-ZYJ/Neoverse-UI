import { attachNavigationDrag } from './navigation-drag.js';
import { attachPointerDrag, type DragFocusOptions } from './selection-drag.js';
import {
  selectionMaterialAttribute,
  selectionPaint,
  trackSelectionMaterial,
} from './selection-paint.js';
import { setSelectionRebound } from './selection-rebound.js';

export interface SelectionPlateOptions extends DragFocusOptions {
  /** A layout owner whose own transitions resize the selection track. */
  layoutOwner?: HTMLElement;
  /** Reveal the selected row at the nearest edge of this track only */
  revealSelected?: boolean;
  /**
   * Elements that form independent selection groups. Moving between groups
   * resets the plate at the destination instead of travelling across the
   * group boundary.
   */
  groupSelector?: string;
  /** Let the user drag the active navigation row vertically. */
  draggable?: boolean;
}

function animationTarget(animation: Animation): Element | null {
  const effect = animation.effect as (AnimationEffect & { target?: Element | null }) | null;
  return effect?.target ?? null;
}

// Size properties that reflow everything below the animated box. Paint-only
// transitions — color, opacity, a press scale — never move the selection and
// must keep the spatial transition intact.
const reflowProperties = new Set([
  'blockSize',
  'columnGap',
  'flexBasis',
  'fontSize',
  'gap',
  'gridTemplateColumns',
  'gridTemplateRows',
  'height',
  'inlineSize',
  'lineHeight',
  'margin',
  'marginBlock',
  'marginBlockEnd',
  'marginBlockStart',
  'marginBottom',
  'marginInline',
  'marginInlineEnd',
  'marginInlineStart',
  'marginLeft',
  'marginRight',
  'marginTop',
  'maxBlockSize',
  'maxHeight',
  'maxInlineSize',
  'maxWidth',
  'minBlockSize',
  'minHeight',
  'minInlineSize',
  'minWidth',
  'padding',
  'paddingBlock',
  'paddingBlockEnd',
  'paddingBlockStart',
  'paddingBottom',
  'paddingInline',
  'paddingInlineEnd',
  'paddingInlineStart',
  'paddingLeft',
  'paddingRight',
  'paddingTop',
  'rowGap',
  'width',
]);

const reflowAnimations = new WeakMap<Animation, boolean>();

function animatesReflow(animation: Animation): boolean {
  const cached = reflowAnimations.get(animation);
  if (cached !== undefined) return cached;
  const effect = animation.effect as KeyframeEffect | null;
  const keyframes = effect?.getKeyframes() ?? [];
  const value = keyframes.some((keyframe) =>
    Object.keys(keyframe).some((property) => reflowProperties.has(property)),
  );
  reflowAnimations.set(animation, value);
  return value;
}

/**
 * Move a full selection plate between items that may sit inside different
 * layout wrappers. Navigation plates follow the selected item's local material
 * scope while the component stylesheet owns the paint.
 */
export function attachSelectionPlate(
  track: HTMLElement,
  indicator: HTMLElement | null,
  selectedSelector: string,
  options: SelectionPlateOptions = {},
): () => void {
  const view = track.ownerDocument.defaultView;
  if (!view) return () => undefined;
  const ownerView = view as Window & typeof globalThis;
  const material = indicator?.classList.contains('ui-navigation-selection')
    ? trackSelectionMaterial(track, indicator)
    : undefined;

  let measureFrame = 0;
  let readyFrame = 0;
  let ready = false;
  let previousSelected: HTMLElement | undefined;
  let blockOffset = 0;
  let viewportHeight = 0;
  let selectedHeight = 0;
  let collapsed = false;
  let dragging = false;
  let releaseVelocity = 0;

  // The measured rect includes every rendered scale above the track. CSS zoom
  // and ancestor scale transforms multiply, so both are divided out before the
  // geometry is written back as layout pixels.
  function cumulativeScale(element: HTMLElement): number {
    let scale = 1;
    let current: HTMLElement | null = element;
    while (current) {
      const style = ownerView.getComputedStyle(current);
      const zoom = Number.parseFloat(style.zoom);
      if (Number.isFinite(zoom) && zoom > 0) scale *= zoom;
      const factor = Number.parseFloat((style.scale || '1').split(/\s+/)[0] ?? '1');
      if (Number.isFinite(factor) && factor > 0) scale *= factor;
      current = current.parentElement;
    }
    return scale;
  }

  // The plate lives above nested layout wrappers, so its own box is not clipped
  // by a collapsing disclosure or a nested scrollport the way the selected item
  // is. Intersect the measured rect with those clipping ancestors between the
  // item and the track; the plate then shrinks with the visible row instead of
  // lingering over empty space.
  function visibleSelectionRect(selected: HTMLElement): {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    readonly scale: number;
  } {
    const selectedRect = selected.getBoundingClientRect();
    let left = selectedRect.left;
    let top = selectedRect.top;
    let right = selectedRect.right;
    let bottom = selectedRect.bottom;
    for (
      let ancestor = selected.parentElement;
      ancestor !== null && ancestor !== track;
      ancestor = ancestor.parentElement
    ) {
      const style = ownerView.getComputedStyle(ancestor);
      const overflowX = style.overflowX || style.overflow;
      const overflowY = style.overflowY || style.overflow;
      if (
        (overflowX === '' || overflowX === 'visible') &&
        (overflowY === '' || overflowY === 'visible')
      ) {
        continue;
      }
      const clip = ancestor.getBoundingClientRect();
      const scaleX = ancestor.offsetWidth > 0 ? clip.width / ancestor.offsetWidth : 1;
      const scaleY = ancestor.offsetHeight > 0 ? clip.height / ancestor.offsetHeight : 1;
      left = Math.max(left, clip.left + ancestor.clientLeft * scaleX);
      right = Math.min(right, clip.left + (ancestor.clientLeft + ancestor.clientWidth) * scaleX);
      top = Math.max(top, clip.top + ancestor.clientTop * scaleY);
      bottom = Math.min(bottom, clip.top + (ancestor.clientTop + ancestor.clientHeight) * scaleY);
    }
    return { left, top, right, bottom, scale: cumulativeScale(track) };
  }

  function write(name: string, value: string): void {
    if (indicator && indicator.style.getPropertyValue(name) !== value) {
      indicator.style.setProperty(name, value);
    }
  }

  // A reflow animation inside the track can move the selection without
  // changing its size or any observed attribute — an expanding disclosure above
  // it grows the list frame by frame. While one runs, the plate tracks the item
  // directly instead of trusting a single measurement.
  function layoutInMotion(): boolean {
    if (typeof track.getAnimations !== 'function') return false;
    function affectsLayout(animation: Animation): boolean {
      if (animation.playState !== 'running') return false;
      const target = animationTarget(animation);
      if (target === null || target === indicator) return false;
      if (!animatesReflow(animation)) return false;
      const endTime = animation.effect?.getComputedTiming().endTime;
      return typeof endTime === 'number' && Number.isFinite(endTime);
    }
    const layoutOwner = options.layoutOwner;
    return (
      (layoutOwner !== undefined &&
        layoutOwner !== track &&
        typeof layoutOwner.getAnimations === 'function' &&
        layoutOwner.getAnimations().some(affectsLayout)) ||
      track.getAnimations({ subtree: true }).some(affectsLayout)
    );
  }

  // Compare layout coordinates rather than viewport rectangles: a manual
  // scroll must survive an unrelated mutation or observer notification.
  function revealRow(selected: HTMLElement, top: number, height: number): boolean {
    const size = track.clientHeight;
    const compact = options.layoutOwner?.hasAttribute('data-collapsed') ?? false;
    const changed =
      previousSelected !== selected ||
      compact !== collapsed ||
      viewportHeight === 0 ||
      size < viewportHeight ||
      Math.abs(top - blockOffset) > 0.5 ||
      Math.abs(height - selectedHeight) > 0.5;
    collapsed = compact;
    viewportHeight = size;
    selectedHeight = height;
    if (!changed || size <= 0) return false;
    const start = track.scrollTop;
    const end = top + height;
    if (top < start && end > start + size) return false;
    if (top < start) track.scrollTop = Math.floor(top);
    else if (end > start + size) track.scrollTop = Math.ceil(end - size);
    else return false;
    return true;
  }

  function clearSelection() {
    previousSelected = undefined;
    material?.select(null);
    if (!indicator) return;
    ownerView.cancelAnimationFrame(readyFrame);
    ready = false;
    indicator.dataset.ready = 'false';
    delete indicator.dataset.instant;
  }

  const measure = () => {
    measureFrame = 0;
    if (dragging) return;
    const wasDragging = indicator?.hasAttribute('data-dragging');
    if (wasDragging) indicator?.removeAttribute('data-dragging');
    const selected = track.querySelector<HTMLElement>(selectedSelector);
    if (!selected) return clearSelection();
    const trackRect = track.getBoundingClientRect();
    const selectedRect = visibleSelectionRect(selected);
    const width = selectedRect.right - selectedRect.left;
    const height = selectedRect.bottom - selectedRect.top;
    if (width <= 0 || height <= 0) return clearSelection();
    const { scale } = selectedRect;
    const top = (selectedRect.top - trackRect.top) / scale - track.clientTop + track.scrollTop;
    const revealed = options.revealSelected && revealRow(selected, top, height / scale);
    const following = layoutInMotion();
    if (!indicator) {
      previousSelected = selected;
      blockOffset = top;
      if (following) schedule();
      return;
    }
    const groupSelector = options.groupSelector;
    const crossesGroup =
      groupSelector !== undefined &&
      previousSelected !== undefined &&
      previousSelected.closest(groupSelector) !== selected.closest(groupSelector);
    const offset =
      (selectedRect.left - trackRect.left) / scale - track.clientLeft + track.scrollLeft;
    const instant = following || crossesGroup || revealed;
    if (instant) indicator.dataset.instant = '';
    if (options.draggable && (wasDragging || top !== blockOffset)) {
      if (ready && !instant && (wasDragging || selected !== previousSelected)) {
        const travel = selectedRect.top - indicator.getBoundingClientRect().top;
        // A plate past the last visible row would extend the native scroll range.
        const clearance =
          travel > 0 ? trackRect.bottom - selectedRect.bottom : selectedRect.top - trackRect.top;
        setSelectionRebound(indicator, travel, {
          axis: 'y',
          targetSize: height / scale,
          clearance,
          velocity: wasDragging ? releaseVelocity : 0,
        });
      } else {
        setSelectionRebound(indicator);
      }
    }
    material?.select(selected);
    blockOffset = top;
    write('--neoverse-selection-offset', `${offset}px`);
    write('--neoverse-selection-block-offset', `${blockOffset}px`);
    write('--neoverse-selection-width', `${width / scale}px`);
    write('--neoverse-selection-height', `${height / scale}px`);
    previousSelected = selected;
    if (following) {
      // Follow the moving layout for as long as it animates; the run ends on the
      // first frame that has no animation left.
      schedule();
    } else if (indicator.hasAttribute('data-instant')) {
      // Commit the tracked frame before restoring transitions so the plate
      // neither lags behind the item nor flies across a group boundary.
      void indicator.offsetWidth;
      delete indicator.dataset.instant;
    }
    if (!ready) {
      readyFrame = ownerView.requestAnimationFrame(() => {
        ready = true;
        indicator.dataset.ready = 'true';
      });
    }
  };

  const schedule = () => {
    if (measureFrame) return;
    measureFrame = ownerView.requestAnimationFrame(measure);
  };

  const ResizeConstructor = ownerView.ResizeObserver ?? globalThis.ResizeObserver;
  const resize =
    ResizeConstructor === undefined ? undefined : new ResizeConstructor(() => schedule());
  const observeSizes = () => {
    if (!resize) return;
    resize.disconnect();
    resize.observe(track);
    const selected = track.querySelector<HTMLElement>(selectedSelector);
    if (selected) resize.observe(selected);
  };

  const changes = new ownerView.MutationObserver((records) => {
    // The plate publishes its own inline geometry; that is not a track change.
    if (records.every((record) => record.target === indicator)) return;
    if (material && !material.layoutChanged(records)) return;
    observeSizes();
    schedule();
  });
  changes.observe(track, {
    subtree: true,
    childList: true,
    attributes: true,
    // Disclosure motion writes inline height/overflow before animating; that
    // first mutation starts the frame loop that follows the clipping region.
    attributeFilter: [
      'class',
      'aria-current',
      'aria-selected',
      'hidden',
      'style',
      ...(material ? [selectionMaterialAttribute] : []),
    ],
  });
  if (options.revealSelected && options.layoutOwner && options.layoutOwner !== track) {
    changes.observe(options.layoutOwner, { attributes: true, attributeFilter: ['data-collapsed'] });
  }
  const draggable = indicator && options.draggable;
  const detachPointer = draggable
    ? attachNavigationDrag(track, indicator, {
        axis: 'y',
        ...(options.focusOnRelease ? { focusOnRelease: options.focusOnRelease } : {}),
        ...(options.groupSelector ? { groupSelector: options.groupSelector } : {}),
        onPreview: (offset) => {
          if (!dragging) indicator.setAttribute('data-dragging', '');
          dragging = true;
          write('--neoverse-selection-block-offset', `${blockOffset + offset}px`);
          return indicator;
        },
        onEnd: (velocity) => {
          dragging = false;
          releaseVelocity = velocity;
          schedule();
        },
      })
    : indicator
      ? attachPointerDrag<HTMLElement>(track, {
          optionSelector: selectedSelector,
          pressSelector: selectedSelector,
        })
      : undefined;
  if (indicator) selectionPaint.add(indicator);
  observeSizes();
  measure();

  return () => {
    changes.disconnect();
    material?.select(null);
    resize?.disconnect();
    detachPointer?.();
    if (indicator) {
      selectionPaint.delete(indicator);
      delete indicator.dataset.dragging;
      if (options.draggable) setSelectionRebound(indicator);
    }
    ownerView.cancelAnimationFrame(measureFrame);
    ownerView.cancelAnimationFrame(readyFrame);
  };
}
