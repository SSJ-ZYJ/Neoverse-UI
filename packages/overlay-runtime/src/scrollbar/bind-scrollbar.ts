import { observeContainerLayout, observeScrollbarLayout } from './scrollbar-layout.js';
import { acquireNativeScrollbarHiding, scrollTimelineConstructor } from './scrollbar-owner.js';

interface ScrollbarOptions {
  target: HTMLElement | undefined;
  horizontal?: boolean;
  observe?: boolean;
  /** Let the scroll source's timeline move the thumb when supported. */
  useScrollTimeline?: boolean;
  autoHideMs: number;
  minThumbRatio: number;
  hideNative: boolean;
}

export interface ScrollbarBinding {
  refresh(): void;
  destroy(): void;
}

export interface ScrollbarState {
  visible: boolean;
  dragging: boolean;
  ratio: number;
  progress: number;
}

/** Bind one axis. The adapters own rendering and target replacement. */
export function bindScrollbar(
  track: HTMLElement,
  thumb: HTMLElement,
  {
    target,
    autoHideMs,
    minThumbRatio,
    hideNative,
    horizontal = false,
    observe = true,
    useScrollTimeline = false,
  }: ScrollbarOptions,
  render: (state: ScrollbarState) => void,
): ScrollbarBinding {
  const viewport = target ?? document.scrollingElement ?? document.documentElement;
  const source = target ?? window;
  const Timeline = useScrollTimeline && scrollTimelineConstructor();
  const timeline = Timeline && new Timeline({ source: viewport, axis: horizontal ? 'x' : 'y' });
  let motion: Animation | undefined;
  let timelineTravel = 0;
  const releaseNative = hideNative ? acquireNativeScrollbarHiding(target) : undefined;
  const autoHide = Number.isFinite(autoHideMs) ? Math.max(0, autoHideMs) : 1200;
  const minimum = Number.isFinite(minThumbRatio) ? Math.min(1, Math.max(0.05, minThumbRatio)) : 0.1;
  let state: ScrollbarState | undefined;
  let locked = false;
  let hovering = false;
  let pointer: number | undefined;
  let offset = 0;
  let timer: number | undefined;

  function metrics() {
    if (horizontal) {
      const width = target ? target.clientWidth : document.documentElement.clientWidth;
      const content = viewport.scrollWidth;
      const max = Math.max(content - width, 0);
      return { max, ratio: max > 1 && width > 0 ? Math.max(minimum, width / content) : 1 };
    }
    const height = target
      ? target.clientHeight
      : Math.max(window.innerHeight, viewport.clientHeight);
    const content = target
      ? target.scrollHeight
      : Math.max(
          viewport.scrollHeight,
          document.documentElement.scrollHeight,
          document.body.scrollHeight,
        );
    const max = Math.max(content - height, 0);
    const ratio = max > 1 && height > 0 ? Math.max(minimum, height / content) : 1;
    return { max, ratio };
  }

  function releaseDrag() {
    if (pointer === undefined) return;
    const id = pointer;
    pointer = undefined;
    if (thumb.hasPointerCapture?.(id)) thumb.releasePointerCapture(id);
  }

  function syncTimeline(ratio: number) {
    if (!timeline) return;
    // WebKit rounds the thumb before resolving percentage translations. On long
    // pages that error multiplies, so measure travel in the track's CSS pixels.
    const distance = (horizontal ? track.clientWidth : track.clientHeight) * (1 - ratio);
    const next = horizontal && viewport.matches(':dir(rtl)') ? -distance : distance;
    if (timelineTravel === next) return;
    timelineTravel = next;
    motion?.cancel();
    if (!distance) {
      motion = undefined;
      return;
    }
    const end = horizontal ? `${distance}px 0` : `0 ${distance}px`;
    motion = thumb.animate(
      { translate: ['0 0', end] },
      { timeline, fill: 'both', direction: next < 0 ? 'reverse' : 'normal' },
    );
  }

  function thumbProgress(max: number) {
    if (max <= 0) return 0;
    const position = horizontal
      ? viewport.scrollLeft + (viewport.matches(':dir(rtl)') ? max : 0)
      : target
        ? target.scrollTop
        : window.scrollY || viewport.scrollTop;
    return Math.min(1, Math.max(0, position / max));
  }

  function scheduleHide() {
    window.clearTimeout(timer);
    if (state?.visible && autoHide > 0 && !hovering && pointer === undefined) {
      timer = window.setTimeout(() => update(false), autoHide);
    }
  }

  function onScroll() {
    if (!timeline || !state?.visible) return refresh();
    // Inherited direction can change without resizing the scrollport. The sign
    // of the travel records which direction the current animation uses.
    const reversed = timelineTravel < 0;
    if (horizontal && viewport.matches(':dir(rtl)') !== reversed) return refresh();
    scheduleHide();
  }

  function update(reveal: boolean) {
    const { max, ratio } = metrics();
    const visible = reveal && !locked && ratio < 1;
    if (!visible) {
      releaseDrag();
      hovering = false;
    }
    syncTimeline(ratio);
    const progress = timeline ? 0 : thumbProgress(max);
    const dragging = pointer !== undefined;
    if (
      state?.visible !== visible ||
      state.dragging !== dragging ||
      state.ratio !== ratio ||
      state.progress !== progress
    ) {
      state = { visible, dragging, ratio, progress };
      render(state);
    }
    scheduleHide();
  }

  function refresh() {
    if (!locked) update(true);
  }

  function enter(event: PointerEvent) {
    if (locked || event.pointerType === 'touch') return;
    hovering = true;
    refresh();
  }

  function leave(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    hovering = false;
    refresh();
  }

  function down(event: PointerEvent) {
    if (locked || event.button !== 0 || pointer !== undefined) return;
    event.stopPropagation();
    const rect = thumb.getBoundingClientRect();
    const point = horizontal ? event.clientX : event.clientY;
    const start = horizontal ? rect.left : rect.top;
    if (point < start || point > (horizontal ? rect.right : rect.bottom)) return;
    event.preventDefault();
    pointer = event.pointerId;
    offset = point - start;
    thumb.setPointerCapture?.(pointer);
    refresh();
  }

  function seek(event: PointerEvent, grabOffset?: number) {
    const { max, ratio } = metrics();
    const rect = track.getBoundingClientRect();
    const length = horizontal ? rect.width : rect.height;
    const travel = length * (1 - ratio);
    if (travel <= 0) return;
    const point = horizontal ? event.clientX - rect.left : event.clientY - rect.top;
    const position = point - (grabOffset ?? (length * ratio) / 2);
    const value = Math.min(1, Math.max(0, position / travel)) * max;
    if (horizontal) {
      const left = viewport.matches(':dir(rtl)') ? value - max : value;
      source.scrollTo({ left, behavior: 'instant' });
    } else source.scrollTo({ top: value, behavior: 'instant' });
    refresh();
  }

  function move(event: PointerEvent) {
    if (pointer !== undefined && pointer === event.pointerId) seek(event, offset);
  }

  function finish(event: PointerEvent) {
    if (event.pointerId !== pointer) return;
    releaseDrag();
    refresh();
  }

  function jump(event: PointerEvent) {
    if (locked || event.button !== 0 || pointer !== undefined) return;
    event.preventDefault();
    seek(event);
  }

  // The overlay is a sibling, so wheel events on its grip cannot bubble to the viewport.
  function wheel(event: WheelEvent) {
    if (!target || event.ctrlKey) return;
    const delta = horizontal ? event.deltaX || event.deltaY : event.deltaY;
    if (!delta) return;
    event.preventDefault();
    const size = horizontal ? target.clientWidth : target.clientHeight;
    const unit = event.deltaMode === 2 ? size : event.deltaMode === 1 ? 16 : 1;
    if (horizontal) target.scrollBy({ left: delta * unit, behavior: 'instant' });
    else target.scrollBy({ top: delta * unit, behavior: 'instant' });
  }

  const stopObserving = target
    ? observe
      ? observeContainerLayout(target, refresh)
      : undefined
    : observeScrollbarLayout(refresh, (next) => {
        locked = next;
        update(!locked);
      });
  source.addEventListener('scroll', onScroll, { passive: true });
  source.addEventListener('keydown', refresh);
  if (target) track.addEventListener('wheel', wheel, { passive: false });
  else window.addEventListener('resize', refresh);
  track.addEventListener('pointerdown', jump);
  track.addEventListener('pointerenter', enter);
  track.addEventListener('pointerleave', leave);
  thumb.addEventListener('pointerdown', down);
  thumb.addEventListener('pointermove', move);
  thumb.addEventListener('pointerup', finish);
  thumb.addEventListener('pointercancel', finish);
  thumb.addEventListener('lostpointercapture', finish);
  refresh();

  function destroy() {
    window.clearTimeout(timer);
    stopObserving?.();
    motion?.cancel();
    source.removeEventListener('scroll', onScroll);
    source.removeEventListener('keydown', refresh);
    if (target) track.removeEventListener('wheel', wheel);
    else window.removeEventListener('resize', refresh);
    track.removeEventListener('pointerdown', jump);
    track.removeEventListener('pointerenter', enter);
    track.removeEventListener('pointerleave', leave);
    thumb.removeEventListener('pointerdown', down);
    thumb.removeEventListener('pointermove', move);
    thumb.removeEventListener('pointerup', finish);
    thumb.removeEventListener('pointercancel', finish);
    thumb.removeEventListener('lostpointercapture', finish);
    releaseDrag();
    releaseNative?.();
  }

  return { refresh, destroy };
}
