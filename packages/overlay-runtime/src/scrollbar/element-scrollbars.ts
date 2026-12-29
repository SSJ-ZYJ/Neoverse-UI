import { bindScrollbar, type ScrollbarBinding, type ScrollbarState } from './bind-scrollbar.js';
import { observeContainerLayout } from './scrollbar-layout.js';
import { acquireNativeScrollbarHiding } from './scrollbar-owner.js';

type Orientation = 'vertical' | 'horizontal' | 'both';

function createRail(target: HTMLElement, frame: HTMLElement, horizontal: boolean) {
  const track = document.createElement('div');
  track.className = 'ui-scrollbar';
  track.dataset.scrollbarScope = 'container';
  track.dataset.orientation = horizontal ? 'horizontal' : 'vertical';
  const thumb = document.createElement('div');
  thumb.className = 'ui-scrollbar__thumb';
  track.append(thumb);
  frame.append(track);
  const render = ({ visible, dragging, progress, ratio }: ScrollbarState) => {
    track.dataset.visible = String(visible);
    track.style.opacity = visible ? '1' : '0';
    track.style.pointerEvents = visible ? 'auto' : 'none';
    track.classList.toggle('ui-scrollbar--dragging', dragging);
    thumb.style[horizontal ? 'width' : 'height'] = `${ratio * 100}%`;
    thumb.style[horizontal ? 'left' : 'top'] = `${progress * (100 - ratio * 100)}%`;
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
      const sx = bounds.width / target.offsetWidth || 1;
      const sy = bounds.height / target.offsetHeight || 1;
      const x = (bounds.left - anchor.left) / sx + target.clientLeft;
      const y = (bounds.top - anchor.top) / sy + target.clientTop;
      frame.style.transform = `translate(${x}px, ${y}px)`;
    }
  }
  function layout() {
    frame.style.width = `${target.clientWidth}px`;
    frame.style.height = `${target.clientHeight}px`;
    position();
    for (const rail of rails) rail.refresh();
  }
  const stop = observeContainerLayout(target, layout);
  const resize = new window.ResizeObserver(position);
  if (!inside) resize.observe(parent);
  target.addEventListener('scroll', position, { passive: true });
  window.addEventListener('resize', position);
  layout();
  return () => {
    stop();
    resize.disconnect();
    target.removeEventListener('scroll', position);
    window.removeEventListener('resize', position);
    for (const rail of rails) rail.destroy();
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
