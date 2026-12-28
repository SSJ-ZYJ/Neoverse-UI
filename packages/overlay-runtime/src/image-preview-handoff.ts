import { focusElement, takePointerTarget } from './anchored-overlay/focus-modality.js';
import { closeModalWithMotion, openModalWithFocusOrigin } from './document-modal.js';
import {
  animateOccludedOrigin,
  buildChromeKeyframes,
  hasChromeEdges,
  previewFrame,
  resolveOccludedOriginMask,
  stageChromeClip,
  type ThumbnailFlightTarget,
} from './image-preview-chrome-flight.js';
import {
  type CornerRadii,
  createRect,
  intersectRect,
  isVisibleRect,
  trimClipForChromeOccluders,
} from './image-preview-occlusion.js';

const sharedAttribute = 'data-neoverse-image-preview-shared';
const originAttribute = 'data-neoverse-image-preview-origin';
const movingAttribute = 'data-neoverse-image-preview-moving';
const occluderAttribute = 'data-neoverse-glass-occluder';

function uniformRadii(radius: number): CornerRadii {
  return { topLeft: radius, topRight: radius, bottomRight: radius, bottomLeft: radius };
}

function positionOffset(value: string | undefined, space: number) {
  if (!value) return space / 2;
  if (value === 'left' || value === 'top') return 0;
  if (value === 'right' || value === 'bottom') return space;
  if (value.endsWith('%')) return (space * Number.parseFloat(value)) / 100;
  return value.endsWith('px') ? Number.parseFloat(value) : space / 2;
}

function thumbnail(
  origin: HTMLImageElement | null | undefined,
  view: Window,
  dialog?: HTMLDialogElement,
): ThumbnailFlightTarget | undefined {
  if (!origin?.isConnected || !origin.complete || !origin.naturalWidth) return;
  const style = view.getComputedStyle(origin);
  if (style.visibility !== 'visible') return;
  const rect = origin.getBoundingClientRect();
  if (!isVisibleRect(rect)) return;

  const baseRadius = Number.parseFloat(style.borderTopLeftRadius) || 0;
  const radii: CornerRadii = {
    topLeft: baseRadius,
    topRight: Number.parseFloat(style.borderTopRightRadius) || baseRadius,
    bottomRight: Number.parseFloat(style.borderBottomRightRadius) || baseRadius,
    bottomLeft: Number.parseFloat(style.borderBottomLeftRadius) || baseRadius,
  };
  let clip = rect;
  for (let parent = origin.parentElement; parent; parent = parent.parentElement) {
    if (parent === origin.ownerDocument.documentElement || parent === origin.ownerDocument.body)
      break;
    const parentStyle = view.getComputedStyle(parent);
    if (parentStyle.overflowX === 'visible' && parentStyle.overflowY === 'visible') continue;
    const parentRect = parent.getBoundingClientRect();
    const boundedX = parentStyle.overflowX !== 'visible';
    const boundedY = parentStyle.overflowY !== 'visible';
    const bounds = createRect(
      boundedX ? parentRect.left : clip.left,
      boundedY ? parentRect.top : clip.top,
      boundedX ? parentRect.width : clip.width,
      boundedY ? parentRect.height : clip.height,
    );
    const next = intersectRect(clip, bounds);
    if (next.width < clip.width || next.height < clip.height) {
      const parentRadius = Number.parseFloat(parentStyle.borderTopLeftRadius) || 0;
      const keepsTop = parentRect.top >= clip.top - 0.5;
      const keepsBottom = parentRect.bottom <= clip.bottom + 0.5;
      const keepsLeft = parentRect.left >= clip.left - 0.5;
      const keepsRight = parentRect.right <= clip.right + 0.5;
      if (keepsTop && keepsLeft) radii.topLeft = Math.max(radii.topLeft, parentRadius);
      if (keepsTop && keepsRight) radii.topRight = Math.max(radii.topRight, parentRadius);
      if (keepsBottom && keepsRight) radii.bottomRight = Math.max(radii.bottomRight, parentRadius);
      if (keepsBottom && keepsLeft) radii.bottomLeft = Math.max(radii.bottomLeft, parentRadius);
    }
    clip = next;
  }
  if (!isVisibleRect(clip)) return;

  let box = rect;
  if (style.objectFit !== 'fill') {
    const contain = Math.min(rect.width / origin.naturalWidth, rect.height / origin.naturalHeight);
    const cover = Math.max(rect.width / origin.naturalWidth, rect.height / origin.naturalHeight);
    const scale =
      style.objectFit === 'cover'
        ? cover
        : style.objectFit === 'none'
          ? 1
          : style.objectFit === 'scale-down'
            ? Math.min(1, contain)
            : contain;
    const width = origin.naturalWidth * scale;
    const height = origin.naturalHeight * scale;
    const [x, y] = style.objectPosition.split(/\s+/);
    box = createRect(
      rect.left + positionOffset(x, rect.width - width),
      rect.top + positionOffset(y, rect.height - height),
      width,
      height,
    );
    clip = intersectRect(clip, box);
  }
  if (!isVisibleRect(clip)) return;

  const contentClip = clip;
  const contentRadii: CornerRadii = { ...radii };
  clip = intersectRect(clip, createRect(0, 0, view.innerWidth, view.innerHeight));
  if (!isVisibleRect(clip)) return;
  if (clip.top > contentClip.top + 0.5) {
    radii.topLeft = 0;
    radii.topRight = 0;
  }
  if (clip.bottom < contentClip.bottom - 0.5) {
    radii.bottomLeft = 0;
    radii.bottomRight = 0;
  }
  if (clip.left > contentClip.left + 0.5) {
    radii.topLeft = 0;
    radii.bottomLeft = 0;
  }
  if (clip.right < contentClip.right - 0.5) {
    radii.topRight = 0;
    radii.bottomRight = 0;
  }

  const viewportClip = clip;
  const viewportRadii: CornerRadii = { ...radii };
  const trimmed = trimClipForChromeOccluders(origin, clip, radii, view, dialog);
  if (!isVisibleRect(trimmed.clip)) return;
  // On chrome-occluded edges, start from the un-viewport-clipped bounds so scrolled thumbnails do not stay sliced in mid-air.
  const baseLeft = trimmed.edges.left !== undefined ? contentClip.left : viewportClip.left;
  const baseTop = trimmed.edges.top !== undefined ? contentClip.top : viewportClip.top;
  const baseRight = trimmed.edges.right !== undefined ? contentClip.right : viewportClip.right;
  const baseBottom = trimmed.edges.bottom !== undefined ? contentClip.bottom : viewportClip.bottom;
  const baseClip = createRect(baseLeft, baseTop, baseRight - baseLeft, baseBottom - baseTop);
  const baseRadii: CornerRadii = {
    topLeft:
      trimmed.edges.top !== undefined || trimmed.edges.left !== undefined
        ? contentRadii.topLeft
        : viewportRadii.topLeft,
    topRight:
      trimmed.edges.top !== undefined || trimmed.edges.right !== undefined
        ? contentRadii.topRight
        : viewportRadii.topRight,
    bottomRight:
      trimmed.edges.bottom !== undefined || trimmed.edges.right !== undefined
        ? contentRadii.bottomRight
        : viewportRadii.bottomRight,
    bottomLeft:
      trimmed.edges.bottom !== undefined || trimmed.edges.left !== undefined
        ? contentRadii.bottomLeft
        : viewportRadii.bottomLeft,
  };
  return { rect, box, clip: trimmed.clip, baseClip, radii, baseRadii, edges: trimmed.edges };
}

interface SavedClipPath {
  element: HTMLElement;
  value: string;
  priority: string;
}

/** Animate the modal's own image between its viewport rectangle and an optional thumbnail. */
export function createImagePreviewHandoff() {
  let flight: Animation | undefined;
  let originFlight: Animation | undefined;
  const savedClipPaths: SavedClipPath[] = [];
  let source: HTMLImageElement | null | undefined;
  let currentDialog: HTMLDialogElement | undefined;
  let currentImage: HTMLImageElement | undefined;
  let cancelLoad: (() => void) | undefined;

  function setStaticClipPath(element: HTMLElement, value: string) {
    savedClipPaths.push({
      element,
      value: element.style.getPropertyValue('clip-path'),
      priority: element.style.getPropertyPriority('clip-path'),
    });
    element.style.setProperty('clip-path', value);
  }

  function restoreClipPaths() {
    for (let index = savedClipPaths.length - 1; index >= 0; index -= 1) {
      const saved = savedClipPaths[index];
      if (!saved) continue;
      if (saved.value) saved.element.style.setProperty('clip-path', saved.value, saved.priority);
      else if (typeof saved.element.style.removeProperty === 'function')
        saved.element.style.removeProperty('clip-path');
      else saved.element.style.setProperty('clip-path', '');
    }
    savedClipPaths.length = 0;
  }

  function settle() {
    flight?.cancel();
    flight = undefined;
    originFlight?.cancel();
    originFlight = undefined;
    restoreClipPaths();
    currentDialog?.removeAttribute(movingAttribute);
  }

  function clearFlight() {
    cancelLoad?.();
    settle();
    source?.removeAttribute(originAttribute);
    currentDialog?.removeAttribute(sharedAttribute);
    source = undefined;
    currentImage = undefined;
  }

  function clear() {
    clearFlight();
    currentDialog?.removeAttribute(occluderAttribute);
    currentDialog = undefined;
  }

  function sync(
    dialog: HTMLDialogElement,
    image: HTMLImageElement,
    origin: HTMLImageElement | null | undefined,
    open: boolean,
  ): (() => void) | undefined {
    if (!open && !dialog.open) return;
    const scrim = dialog.querySelector<HTMLElement>('[data-neoverse-image-preview-scrim]');
    const opening = !dialog.open;
    const fresh = open && (opening || currentImage !== image);
    if (fresh) {
      clearFlight();
      currentDialog = dialog;
    } else if (!open && cancelLoad) {
      // Never expose a late photo in the middle of a return that has no image to animate.
      cancelLoad();
      return closeModalWithMotion(dialog, scrim ?? dialog, undefined, clear);
    }
    const view = dialog.ownerDocument.defaultView;
    const stage = image.parentElement;

    const motion =
      view &&
      scrim &&
      stage &&
      typeof image.animate === 'function' &&
      !view.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const waiting = fresh && motion && origin && !image.complete;
    const target =
      motion &&
      (fresh || currentImage === image) &&
      image.complete &&
      image.naturalWidth > 0 &&
      image.naturalHeight > 0
        ? thumbnail(fresh ? origin : source, view, dialog)
        : undefined;
    if (fresh && (waiting || target)) {
      source = origin;
      dialog.setAttribute(sharedAttribute, '');
    }
    if (opening) {
      // WebKit can leave the previous element focused on click. Give showModal()
      // the actual opener even when reduced motion skips the thumbnail flight.
      const document = dialog.ownerDocument;
      const pressed = takePointerTarget(document);
      if (pressed && origin?.ownerDocument === document) {
        const trigger = origin.closest<HTMLElement>('button, a[href], [role="button"][tabindex]');
        if (
          trigger?.contains(pressed) &&
          trigger !== document.activeElement &&
          !trigger.closest(':disabled, [inert], [aria-disabled="true"]')
        ) {
          focusElement(trigger);
        }
      }
      openModalWithFocusOrigin(dialog);
      dialog.setAttribute(occluderAttribute, 'topmost');
    }

    // Keep native dismissal and the toolbar available while a cold photo loads.
    // Each source owns a distinct image node, so a late event cannot fly its successor.
    if (waiting) {
      const cancel = () => {
        image.removeEventListener('load', resume);
        image.removeEventListener('error', resume);
        image.hidden = false;
        stage.removeAttribute('aria-busy');
        cancelLoad = undefined;
      };
      const resume = (event: Event) => {
        if (cancelLoad !== cancel) return;
        if (event.type === 'error' || !dialog.open || !dialog.isConnected || !image.isConnected) {
          clearFlight();
          return;
        }
        cancel();
        sync(dialog, image, origin, true);
      };
      cancelLoad = cancel;
      image.hidden = true;
      stage.setAttribute('aria-busy', 'true');
      image.addEventListener('load', resume);
      image.addEventListener('error', resume);
      return;
    }
    if (!motion || !target || !currentDialog) {
      if (open) {
        clearFlight();
        return;
      }
      return closeModalWithMotion(dialog, scrim ?? dialog, undefined, clear);
    }

    currentImage = image;
    const painted = image.getBoundingClientRect();
    const paintStyle = view.getComputedStyle(image);
    const interruptedClip =
      flight && paintStyle.clipPath && paintStyle.clipPath !== 'none'
        ? paintStyle.clipPath
        : undefined;
    const stageClip = stage.getBoundingClientRect();
    const radius = Number.parseFloat(paintStyle.borderTopLeftRadius) || 0;
    dialog.setAttribute(movingAttribute, '');
    flight?.cancel();
    originFlight?.cancel();
    originFlight = undefined;
    restoreClipPaths();

    // Read the image's layout rectangle without the pan/zoom transform, then
    // restore that transform before playback. All reads/writes occur pre-paint.
    const transform = image.style.getPropertyValue('transform');
    const priority = image.style.getPropertyPriority('transform');
    image.style.setProperty('transform', 'none', 'important');
    const base = image.getBoundingClientRect();
    image.style.setProperty('transform', transform, priority);
    if (!isVisibleRect(base) || !isVisibleRect(painted)) {
      clearFlight();
      if (!open) return closeModalWithMotion(dialog, scrim ?? dialog, undefined, clear);
      return;
    }
    const photo = previewFrame(base, target.box, target.clip, target.radii);
    const resting = opening ? base : image.getBoundingClientRect();
    const previewRadii = uniformRadii(radius);
    const modalBox = open ? resting : painted;
    const modalClip = intersectRect(modalBox, stageClip);
    const steady = previewFrame(base, resting, intersectRect(resting, stageClip), previewRadii);
    const from = fresh ? photo : previewFrame(base, painted, modalClip, previewRadii);
    if (interruptedClip) from.clipPath = interruptedClip;

    // Use the shared spatial timing for the photograph; the scrim and toolbar
    // can fade independently without fading or duplicating the moving image.
    const style = view.getComputedStyle(scrim);
    const durationValue = style.transitionDuration.split(',')[0]?.trim() ?? '';
    const duration = Number.parseFloat(durationValue) * (durationValue.endsWith('ms') ? 1 : 1000);
    if (!Number.isFinite(duration) || duration <= 1) {
      clearFlight();
      if (!open) return closeModalWithMotion(dialog, scrim ?? dialog, undefined, clear);
      return;
    }
    source?.setAttribute(originAttribute, '');
    const keyframes =
      !interruptedClip && hasChromeEdges(target.edges)
        ? buildChromeKeyframes(base, target, modalBox, modalClip, previewRadii, open)
        : [from, open ? steady : photo];
    if (hasChromeEdges(target.edges)) {
      const stageGuard = stageChromeClip(
        stageClip,
        modalBox,
        target.edges,
        view.innerWidth,
        view.innerHeight,
      );
      if (stageGuard) setStaticClipPath(stage, stageGuard);
    }
    // Keep the final clip-path statically on the image while closing so Chromium's
    // composited clip-path teardown cannot momentarily reveal the unclipped top edge.
    if (!open && typeof photo.clipPath === 'string') {
      setStaticClipPath(image, photo.clipPath);
    }
    const animation = image.animate(keyframes, {
      duration,
      easing: style.transitionTimingFunction,
      fill: 'both',
    });
    flight = animation;
    const originMask =
      hasChromeEdges(target.edges) && source
        ? resolveOccludedOriginMask(target, modalBox, open)
        : undefined;
    if (originMask && source) {
      setStaticClipPath(source, originMask.clipPath);
      originFlight = animateOccludedOrigin(
        source,
        originMask.crossing,
        open,
        duration,
        style.transitionTimingFunction,
      );
    }
    const cancelOnResize = () => {
      if (flight !== animation) return;
      animation.cancel();
      originFlight?.cancel();
    };
    view.addEventListener('resize', cancelOnResize, { once: true });
    const finished = animation.finished
      .catch(() => undefined)
      .finally(() => {
        view.removeEventListener('resize', cancelOnResize);
      });
    if (open) {
      void finished.then(() => {
        if (flight !== animation) return;
        settle();
      });
      return;
    }

    return closeModalWithMotion(dialog, scrim, finished, clear);
  }

  return { sync, clear, settle };
}
