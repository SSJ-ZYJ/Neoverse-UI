import {
  acquireNativeScrollbarHiding,
  observeScrollbarLayout,
  prefersNativeDocumentScrollbar,
} from '@neoverse-ui/overlay-runtime';
import { type HTMLAttributes, useEffect, useRef, useState } from 'react';

export interface UiScrollbarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  autoHideMs?: number;
  minThumbRatio?: number;
  refreshKey?: string | number;
  hideNative?: boolean;
  nativeOnly?: boolean;
}

export function UiScrollbar({
  autoHideMs = 1200,
  minThumbRatio = 0.1,
  refreshKey,
  hideNative = true,
  nativeOnly: forceNative = false,
  className = '',
  style,
  ...rest
}: UiScrollbarProps) {
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const refresh = useRef<(() => void) | null>(null);
  const previousRefreshKey = useRef(refreshKey);
  const [embedded, setEmbedded] = useState(false);
  const nativeOnly = forceNative || embedded;
  const [state, setState] = useState({ visible: false, dragging: false, ratio: 1, progress: 0 });
  useEffect(() => {
    if (forceNative) return;
    if (prefersNativeDocumentScrollbar()) {
      setEmbedded(true);
      return;
    }
    const trackNode = track.current;
    const thumbNode = thumb.current;
    if (!trackNode || !thumbNode) return;
    const scrollElement = (document.scrollingElement ?? document.documentElement) as HTMLElement;
    const autoHide = Number.isFinite(autoHideMs) ? Math.max(0, autoHideMs) : 1200;
    const minimum = Number.isFinite(minThumbRatio)
      ? Math.min(1, Math.max(0.05, minThumbRatio))
      : 0.1;
    let locked = false;
    let dragging = false;
    let hovering = false;
    let dragOffset = 0;
    let activePointer: number | undefined;
    let previousBehavior: string | undefined;
    let behaviorPriority = '';
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let visible = false;
    const releaseNative = hideNative ? acquireNativeScrollbarHiding() : () => undefined;
    const metrics = () => {
      const rect = trackNode.getBoundingClientRect();
      const trackHeight = rect.height || window.innerHeight;
      const viewport = Math.max(window.innerHeight, scrollElement.clientHeight);
      const content = Math.max(
        scrollElement.scrollHeight,
        document.documentElement.scrollHeight,
        document.body?.scrollHeight ?? 0,
        viewport,
      );
      const max = Math.max(content - viewport, 0);
      const ratio = Math.min(1, Math.max(viewport / content, minimum));
      return {
        top: rect.height ? rect.top : 0,
        trackHeight,
        max,
        ratio,
        travel: trackHeight * (1 - ratio),
      };
    };
    const update = () => {
      const measurement = metrics();
      const next = {
        visible: visible && measurement.max > 1 && measurement.trackHeight > 0,
        dragging,
        ratio: measurement.max > 1 ? measurement.ratio : 1,
        progress:
          measurement.max > 0
            ? Math.min(1, Math.max(window.scrollY || scrollElement.scrollTop, 0) / measurement.max)
            : 0,
      };
      setState((previous) =>
        previous.visible === next.visible &&
        previous.dragging === next.dragging &&
        previous.ratio === next.ratio &&
        previous.progress === next.progress
          ? previous
          : next,
      );
    };
    const show = () => {
      if (locked) return;
      visible = true;
      clearTimeout(hideTimer);
      update();
      if (autoHide > 0 && !dragging && !hovering)
        hideTimer = setTimeout(() => {
          visible = false;
          update();
        }, autoHide);
    };
    const enter = (event: PointerEvent) => {
      if (locked || event.pointerType === 'touch') return;
      hovering = true;
      show();
    };
    const leave = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      hovering = false;
      show();
    };
    const setTop = (top: number) => {
      window.scrollTo({ top: Math.max(0, top), left: 0, behavior: 'auto' });
      scrollElement.scrollTop = Math.max(0, top);
    };
    const restoreBehavior = () => {
      if (previousBehavior === undefined) return;
      if (previousBehavior)
        scrollElement.style.setProperty('scroll-behavior', previousBehavior, behaviorPriority);
      else scrollElement.style.removeProperty('scroll-behavior');
      previousBehavior = undefined;
    };
    const down = (event: PointerEvent) => {
      if (locked || event.button !== 0 || dragging) return;
      event.stopPropagation();
      const rect = thumbNode.getBoundingClientRect();
      if (event.clientY < rect.top || event.clientY > rect.bottom) return;
      event.preventDefault();
      dragging = true;
      activePointer = event.pointerId;
      dragOffset = event.clientY - rect.top;
      previousBehavior = scrollElement.style.getPropertyValue('scroll-behavior');
      behaviorPriority = scrollElement.style.getPropertyPriority('scroll-behavior');
      scrollElement.style.setProperty('scroll-behavior', 'auto');
      thumbNode.setPointerCapture?.(event.pointerId);
      show();
    };
    const move = (event: PointerEvent) => {
      if (!dragging || event.pointerId !== activePointer) return;
      const measurement = metrics();
      if (measurement.travel <= 0) return;
      setTop(
        Math.min(
          1,
          Math.max(0, (event.clientY - measurement.top - dragOffset) / measurement.travel),
        ) * measurement.max,
      );
      show();
    };
    const releaseDrag = () => {
      if (activePointer === undefined) return;
      const pointer = activePointer;
      activePointer = undefined;
      dragging = false;
      restoreBehavior();
      if (thumbNode.hasPointerCapture?.(pointer)) thumbNode.releasePointerCapture(pointer);
    };
    const finish = (event: PointerEvent) => {
      if (event.pointerId !== activePointer) return;
      releaseDrag();
      show();
    };
    const trackDown = (event: PointerEvent) => {
      if (locked || event.button !== 0) return;
      const measurement = metrics();
      if (measurement.travel <= 0) return;
      event.preventDefault();
      setTop(
        Math.min(
          1,
          Math.max(
            0,
            (event.clientY - measurement.top - (measurement.trackHeight * measurement.ratio) / 2) /
              measurement.travel,
          ),
        ) * measurement.max,
      );
      show();
    };
    refresh.current = show;
    const stopObservingLayout = observeScrollbarLayout(show, (next) => {
      locked = next;
      if (!locked) {
        show();
        return;
      }
      releaseDrag();
      clearTimeout(hideTimer);
      hovering = false;
      visible = false;
      setState((previous) => ({ ...previous, visible: false, dragging: false }));
    });
    show();
    window.addEventListener('scroll', show, { passive: true });
    window.addEventListener('resize', show);
    window.addEventListener('keydown', show);
    trackNode.addEventListener('pointerdown', trackDown);
    trackNode.addEventListener('pointerenter', enter);
    trackNode.addEventListener('pointerleave', leave);
    thumbNode.addEventListener('pointerdown', down);
    thumbNode.addEventListener('pointermove', move);
    thumbNode.addEventListener('pointerup', finish);
    thumbNode.addEventListener('pointercancel', finish);
    thumbNode.addEventListener('lostpointercapture', finish);
    return () => {
      clearTimeout(hideTimer);
      stopObservingLayout();
      releaseDrag();
      releaseNative();
      window.removeEventListener('scroll', show);
      window.removeEventListener('resize', show);
      window.removeEventListener('keydown', show);
      trackNode.removeEventListener('pointerdown', trackDown);
      trackNode.removeEventListener('pointerenter', enter);
      trackNode.removeEventListener('pointerleave', leave);
      thumbNode.removeEventListener('pointerdown', down);
      thumbNode.removeEventListener('pointermove', move);
      thumbNode.removeEventListener('pointerup', finish);
      thumbNode.removeEventListener('pointercancel', finish);
      thumbNode.removeEventListener('lostpointercapture', finish);
      refresh.current = null;
    };
  }, [autoHideMs, minThumbRatio, hideNative, forceNative]);
  useEffect(() => {
    if (previousRefreshKey.current === refreshKey) return;
    previousRefreshKey.current = refreshKey;
    refresh.current?.();
  }, [refreshKey]);
  return (
    <div
      {...rest}
      ref={track}
      className={`ui-scrollbar${state.dragging ? ' ui-scrollbar--dragging' : ''} ${className}`}
      style={{
        ...style,
        opacity: state.visible ? 1 : 0,
        pointerEvents: state.visible ? 'auto' : 'none',
      }}
      data-visible={state.visible ? 'true' : 'false'}
      hidden={nativeOnly || rest.hidden}
      data-native-only={nativeOnly || undefined}
      data-hide-native={hideNative && !nativeOnly ? 'true' : 'false'}
      aria-hidden="true"
    >
      <div
        ref={thumb}
        className="ui-scrollbar__thumb"
        style={{
          height: `${state.ratio * 100}%`,
          top: `${state.progress * (100 - state.ratio * 100)}%`,
        }}
      />
    </div>
  );
}
