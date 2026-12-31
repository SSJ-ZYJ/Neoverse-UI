import { bindScrollbar, type ScrollbarBinding, type ScrollbarState } from './bind-scrollbar.js';
import { observeContainerLayout } from './scrollbar-layout.js';
import { acquireNativeScrollbarHiding } from './scrollbar-owner.js';

type Orientation = 'vertical' | 'horizontal' | 'both';
const overlayOffset = '--neoverse-overlay-scroll-offset';

/** Keep the panel edge stationary while its rows scroll */
export function syncOverlayScrollOffset(overlay: HTMLElement) {
  const { scrollLeft, scrollTop } = overlay;
  overlay.style.setProperty(
    overlayOffset,
    scrollLeft || scrollTop ? `${scrollLeft}px ${scrollTop}px` : '',
  );
}

function createRail(target: HTMLElement, frame: HTMLElement, horizontal: boolean) {
  const track = document.createElement('div');
  track.className = 'ui-scrollbar';
  track.dataset.scrollbarScope = 'container';
  track.dataset.orientation = horizontal ? 'horizontal' : 'vertical';
  const thumb = document.createElement('div');
  thumb.className = 'ui-scrollbar__thumb';
  track.append(thumb);
  frame.append(track);
  let previous: ScrollbarState | undefined;
  const render = (state: ScrollbarState) => {
    const { visible, dragging, progress, ratio } = state;
    // A same-value dataset write still wakes document-wide mutation observers.
    if (previous?.visible !== visible) {
      track.dataset.visible = String(visible);
      track.style.opacity = visible ? '1' : '0';
      track.style.pointerEvents = visible ? 'auto' : 'none';
    }
    if (previous?.dragging !== dragging) track.classList.toggle('ui-scrollbar--dragging', dragging);
    if (previous?.ratio !== ratio) {
      if (!horizontal) target.toggleAttribute('data-neoverse-scrollbar-overflow-y', ratio < 1);
      thumb.style[horizontal ? 'width' : 'height'] = `${ratio * 100}%`;
    }
    if (previous?.progress !== progress || previous.ratio !== ratio) {
      thumb.style[horizontal ? 'left' : 'top'] = `${progress * (100 - ratio * 100)}%`;
    }
    previous = state;
  };
  return bindScrollbar(
    track,
    thumb,
    {
      target,
      horizontal,
      autoHideMs: 1200,
      minThumbRatio: 0.1,
      hideNative: false,
      observe: false,
      useScrollTimeline: true,
    },
    render,
  );
}

/** Attach the same overlay to native scrollports whose markup cannot take a wrapper. */
export function bindElementScrollbars(target: HTMLElement, orientation: Orientation = 'both') {
  const inside = target.matches('dialog, [popover], .ui-overlay-panel') || !target.parentElement;
  const parent = inside ? target : (target.parentElement ?? target);
  const origin = document.createElement('div');
  origin.className = 'ui-scrollbar-origin';
  // Surface recipes can position every direct child relative to their backdrop.
  // The measurement origin must never join the host's flex or grid layout.
  origin.style.position = 'absolute';
  origin.setAttribute('aria-hidden', 'true');
  const frame = document.createElement('div');
  frame.className = 'ui-scrollbar-frame';
  origin.append(frame);
  parent.append(origin);
  const release = acquireNativeScrollbarHiding(target);
  const rails: ScrollbarBinding[] = [];
  if (orientation !== 'horizontal') rails.push(createRail(target, frame, false));
  if (orientation !== 'vertical') rails.push(createRail(target, frame, true));

  function position() {
    if (inside) {
      frame.style.transform = `translate(${target.scrollLeft}px, ${target.scrollTop}px)`;
    } else {
      const bounds = target.getBoundingClientRect();
      const anchor = origin.getBoundingClientRect();
      // The frame has integer CSS dimensions. Rounding a fractional scrollport
      // height instead would amplify a small error over a distant origin.
      const size = frame.getBoundingClientRect();
      const sx = size.width / frame.offsetWidth || 1;
      const sy = size.height / frame.offsetHeight || 1;
      const x = (bounds.left - anchor.left) / sx + target.clientLeft;
      const y = (bounds.top - anchor.top) / sy + target.clientTop;
      frame.style.transform = `translate(${x}px, ${y}px)`;
    }
  }
  function layout() {
    // On resize, the translated frame and rim can extend the scroll range
    // themselves. Let the browser clamp to the rows before restoring both.
    if (inside && target.style.getPropertyValue(overlayOffset)) {
      frame.style.removeProperty('transform');
      target.style.removeProperty(overlayOffset);
      syncOverlayScrollOffset(target);
    }
    frame.style.width = `${target.clientWidth}px`;
    frame.style.height = `${target.clientHeight}px`;
    position();
    for (const rail of rails) rail.refresh();
  }
  const stop = observeContainerLayout(target, layout);
  const resize = new window.ResizeObserver(position);
  if (!inside) {
    resize.observe(parent);
    // Siblings can reflow intermediate containers. The positioning root moves
    // both the rail and scrollport together, so do not track its size animation.
    const root = origin.offsetParent;
    if (root && root !== parent) {
      for (let node = parent.parentElement; node && node !== root; node = node.parentElement) {
        resize.observe(node);
      }
    }
  }
  // A sibling frame is stationary when just the contents of its target scroll.
  if (inside) target.addEventListener('scroll', position, { passive: true });
  window.addEventListener('resize', position);
  layout();
  return () => {
    stop();
    resize.disconnect();
    if (inside) target.removeEventListener('scroll', position);
    window.removeEventListener('resize', position);
    for (const rail of rails) rail.destroy();
    // Anchored panels keep their measured width until the exit finishes.
    if (orientation !== 'horizontal' && !target.matches('.ui-overlay-panel')) {
      target.removeAttribute('data-neoverse-scrollbar-overflow-y');
    }
    // Vue can keep target.nextSibling as the insertion anchor for a keyed
    // replacement. Leave only the empty anchor until the current patch ends.
    if (target.nextSibling === origin) {
      frame.remove();
      queueMicrotask(() => origin.remove());
    } else {
      origin.remove();
    }
    release();
  };
}
