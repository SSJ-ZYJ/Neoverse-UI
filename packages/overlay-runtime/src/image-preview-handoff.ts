import { closeModalWithMotion, openModalWithFocusOrigin } from './document-modal.js';

const sharedAttribute = 'data-neoverse-image-preview-shared';
const originAttribute = 'data-neoverse-image-preview-origin';
const movingAttribute = 'data-neoverse-image-preview-moving';

function intersect(a: DOMRect, b: DOMRect): DOMRect {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  return new DOMRect(
    left,
    top,
    Math.max(0, Math.min(a.right, b.right) - left),
    Math.max(0, Math.min(a.bottom, b.bottom) - top),
  );
}

function visible(rect: DOMRect) {
  return rect.width > 1 && rect.height > 1;
}

function positionOffset(value: string | undefined, space: number) {
  if (!value) return space / 2;
  if (value === 'left' || value === 'top') return 0;
  if (value === 'right' || value === 'bottom') return space;
  if (value.endsWith('%')) return (space * Number.parseFloat(value)) / 100;
  return value.endsWith('px') ? Number.parseFloat(value) : space / 2;
}

function thumbnail(origin: HTMLImageElement | null | undefined, view: Window) {
  if (!origin?.isConnected || !origin.complete || !origin.naturalWidth) return;
  const style = view.getComputedStyle(origin);
  if (style.visibility !== 'visible') return;
  const rect = origin.getBoundingClientRect();
  if (!visible(rect)) return;

  let radius = Number.parseFloat(style.borderTopLeftRadius) || 0;
  let clip = intersect(rect, new DOMRect(0, 0, view.innerWidth, view.innerHeight));
  for (let parent = origin.parentElement; parent; parent = parent.parentElement) {
    if (parent === origin.ownerDocument.documentElement || parent === origin.ownerDocument.body)
      break;
    const parentStyle = view.getComputedStyle(parent);
    if (parentStyle.overflowX === 'visible' && parentStyle.overflowY === 'visible') continue;
    const parentRect = parent.getBoundingClientRect();
    const boundedX = parentStyle.overflowX !== 'visible';
    const boundedY = parentStyle.overflowY !== 'visible';
    const bounds = new DOMRect(
      boundedX ? parentRect.left : clip.left,
      boundedY ? parentRect.top : clip.top,
      boundedX ? parentRect.width : clip.width,
      boundedY ? parentRect.height : clip.height,
    );
    const next = intersect(clip, bounds);
    if (next.width < clip.width || next.height < clip.height) {
      radius = Math.max(radius, Number.parseFloat(parentStyle.borderTopLeftRadius) || 0);
    }
    clip = next;
  }
  if (!visible(clip)) return;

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
    box = new DOMRect(
      rect.left + positionOffset(x, rect.width - width),
      rect.top + positionOffset(y, rect.height - height),
      width,
      height,
    );
    clip = intersect(clip, box);
  }
  return visible(clip) ? { box, clip, radius } : undefined;
}

function frame(base: DOMRect, box: DOMRect, clip: DOMRect, radius: number): Keyframe {
  const sx = box.width / base.width;
  const sy = box.height / base.height;
  const dx = box.left + box.width / 2 - (base.left + base.width / 2);
  const dy = box.top + box.height / 2 - (base.top + base.height / 2);
  const top = Math.max(0, clip.top - box.top);
  const right = Math.max(0, box.right - clip.right);
  const bottom = Math.max(0, box.bottom - clip.bottom);
  const left = Math.max(0, clip.left - box.left);
  return {
    transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
    clipPath: `inset(${top / sy}px ${right / sx}px ${bottom / sy}px ${left / sx}px round ${radius / sx}px / ${radius / sy}px)`,
  };
}

/** Animate the modal's own image between its viewport rectangle and an optional thumbnail. */
export function createImagePreviewHandoff() {
  let flight: Animation | undefined;
  let source: HTMLImageElement | null | undefined;
  let currentDialog: HTMLDialogElement | undefined;

  function settle() {
    flight?.cancel();
    flight = undefined;
    currentDialog?.removeAttribute(movingAttribute);
  }

  function clear() {
    settle();
    source?.removeAttribute(originAttribute);
    currentDialog?.removeAttribute(sharedAttribute);
    source = undefined;
    currentDialog = undefined;
  }

  function sync(
    dialog: HTMLDialogElement,
    image: HTMLImageElement,
    origin: HTMLImageElement | null | undefined,
    open: boolean,
  ): (() => void) | undefined {
    const view = dialog.ownerDocument.defaultView;
    const scrim = dialog.querySelector<HTMLElement>('[data-neoverse-image-preview-scrim]');
    const stage = image.parentElement;
    const fresh = !dialog.open && open;
    if (!fresh && !dialog.open) return;

    const motion =
      view &&
      scrim &&
      stage &&
      typeof image.animate === 'function' &&
      !view.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target =
      motion && (fresh || currentDialog === dialog)
        ? thumbnail(fresh ? origin : source, view)
        : undefined;
    if (fresh) {
      clear();
      if (target) {
        source = origin;
        currentDialog = dialog;
        dialog.setAttribute(sharedAttribute, '');
      }
      openModalWithFocusOrigin(dialog);
    }
    if (!motion || !target || !currentDialog) {
      if (open) {
        flight?.cancel();
        dialog.removeAttribute(movingAttribute);
        return;
      }
      const stop = closeModalWithMotion(dialog, currentDialog && scrim ? scrim : dialog);
      return stop;
    }

    const painted = image.getBoundingClientRect();
    const paintStyle = view.getComputedStyle(image);
    const interruptedClip = flight ? paintStyle.clipPath : undefined;
    const stageClip = stage.getBoundingClientRect();
    const radius = Number.parseFloat(paintStyle.borderTopLeftRadius) || 0;
    dialog.setAttribute(movingAttribute, '');
    flight?.cancel();

    // Read the image's layout rectangle without the pan/zoom transform, then
    // restore that transform before playback. All reads/writes occur pre-paint.
    const transform = image.style.getPropertyValue('transform');
    const priority = image.style.getPropertyPriority('transform');
    image.style.setProperty('transform', 'none', 'important');
    const base = image.getBoundingClientRect();
    image.style.setProperty('transform', transform, priority);
    if (!visible(base) || !visible(painted)) {
      clear();
      if (!open) return closeModalWithMotion(dialog);
      return;
    }
    const photo = frame(base, target.box, target.clip, target.radius);
    const resting = fresh ? base : image.getBoundingClientRect();
    const steady = frame(base, resting, intersect(resting, stageClip), radius);
    const from = fresh ? photo : frame(base, painted, intersect(painted, stageClip), radius);
    if (interruptedClip) from.clipPath = interruptedClip;

    // Use the shared spatial timing for the photograph; the scrim and toolbar
    // can fade independently without fading or duplicating the moving image.
    const style = view.getComputedStyle(scrim);
    const durationValue = style.transitionDuration.split(',')[0]?.trim() ?? '';
    const duration = Number.parseFloat(durationValue) * (durationValue.endsWith('ms') ? 1 : 1000);
    if (!Number.isFinite(duration) || duration <= 1) {
      clear();
      if (!open) return closeModalWithMotion(dialog);
      return;
    }
    source?.setAttribute(originAttribute, '');
    const animation = image.animate([from, open ? steady : photo], {
      duration,
      easing: style.transitionTimingFunction,
      fill: 'both',
    });
    flight = animation;
    const cancelOnResize = () => animation.cancel();
    view.addEventListener('resize', cancelOnResize, { once: true });
    const finished = animation.finished
      .catch(() => undefined)
      .finally(() => {
        view.removeEventListener('resize', cancelOnResize);
      });
    if (open) {
      void finished.then(() => {
        if (flight !== animation) return;
        flight = undefined;
        animation.cancel();
        dialog.removeAttribute(movingAttribute);
      });
      return;
    }

    const stop = closeModalWithMotion(dialog, scrim, finished);
    return stop;
  }

  return { sync, clear, settle };
}
