<script setup lang="ts">
import {
  acquireNativeScrollbarHiding,
  observeScrollbarLayout,
  prefersNativeDocumentScrollbar,
} from '@neoverse-ui/overlay-runtime';
import { computed, onMounted, ref, useAttrs, watch } from 'vue';
import type { ScrollbarProps } from '../../types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ScrollbarProps>(), {
  autoHideMs: 1200,
  minThumbRatio: 0.1,
  hideNative: true,
});

const attrs = useAttrs();
const embedded = ref(false);
const nativeOnly = computed(() => props.nativeOnly || embedded.value);
const trackElement = ref<HTMLElement | null>(null);
const thumbElement = ref<HTMLElement | null>(null);
const isVisible = ref(false);
const hasScrollableContent = ref(false);
const progress = ref(0);
const thumbLengthRatio = ref(1);
const dragging = ref(false);
const dragOffset = ref(0);

let scrollElement: HTMLElement | null = null;
let hideTimer: number | undefined;
let stopObservingLayout: (() => void) | undefined;
let locked = false;
let hovering = false;
let activePointer: number | undefined;
let previousScrollBehavior: string | undefined;
let previousBehaviorPriority = '';
let releaseNativeHiding: (() => void) | undefined;

const normalizedAutoHideMs = computed(() => {
  const value = Number(props.autoHideMs);
  return Number.isFinite(value) ? Math.max(0, value) : 1200;
});
const normalizedMinThumbRatio = computed(() => {
  const value = Number(props.minThumbRatio);
  return Number.isFinite(value) ? Math.min(1, Math.max(0.05, value)) : 0.1;
});
const classes = computed(() => ['ui-scrollbar', { 'ui-scrollbar--dragging': dragging.value }]);
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});
const scrollbarStyle = computed(() => ({
  opacity: isVisible.value && hasScrollableContent.value ? 1 : 0,
  pointerEvents:
    isVisible.value && hasScrollableContent.value ? ('auto' as const) : ('none' as const),
}));
const thumbStyle = computed(() => ({
  height: `${String(thumbLengthRatio.value * 100)}%`,
  top: `${String(progress.value * (100 - thumbLengthRatio.value * 100))}%`,
}));

function resolveScrollElement() {
  return (document.scrollingElement ?? document.documentElement) as HTMLElement;
}

function isDocumentScrollElement(element: HTMLElement) {
  return (
    element === document.scrollingElement ||
    element === document.documentElement ||
    element === document.body
  );
}

function getTrackRect() {
  const rect = trackElement.value?.getBoundingClientRect();
  if (rect && rect.height > 0) return rect;
  return { top: 0, height: window.innerHeight };
}

function getScrollTop() {
  if (!scrollElement) return 0;
  return Math.max(window.scrollY || 0, scrollElement.scrollTop);
}

function readMetrics() {
  const element = scrollElement;
  if (!element) {
    return { maxScroll: 0, thumbHeight: 0, trackHeight: 0, visible: false };
  }

  const trackHeight = Math.max(getTrackRect().height, 0);
  const viewportHeight = Math.max(window.innerHeight, element.clientHeight);
  const scrollHeight = Math.max(
    element.scrollHeight,
    document.documentElement?.scrollHeight ?? 0,
    document.body?.scrollHeight ?? 0,
    viewportHeight,
  );
  const maxScroll = Math.max(scrollHeight - viewportHeight, 0);
  const visible = maxScroll > 1 && trackHeight > 0;

  if (!visible) {
    return { maxScroll, thumbHeight: 0, trackHeight, visible: false };
  }

  const proportionalHeight = (viewportHeight / scrollHeight) * trackHeight;
  const thumbHeight = Math.max(proportionalHeight, trackHeight * normalizedMinThumbRatio.value);
  return {
    maxScroll,
    thumbHeight: Math.min(thumbHeight, trackHeight),
    trackHeight,
    visible,
  };
}

function applyScrollPosition(metrics = readMetrics()) {
  progress.value =
    metrics.maxScroll > 0 ? Math.min(Math.max(getScrollTop() / metrics.maxScroll, 0), 1) : 0;
}
function update() {
  const metrics = readMetrics();
  hasScrollableContent.value = metrics.visible;
  thumbLengthRatio.value =
    metrics.trackHeight > 0 && metrics.visible ? metrics.thumbHeight / metrics.trackHeight : 1;
  applyScrollPosition(metrics);
  if (!metrics.visible) isVisible.value = false;
}

function scheduleHide() {
  if (hideTimer !== undefined) window.clearTimeout(hideTimer);
  hideTimer = undefined;
  if (locked || normalizedAutoHideMs.value <= 0 || hovering || dragging.value) return;
  hideTimer = window.setTimeout(() => {
    isVisible.value = false;
    hideTimer = undefined;
  }, normalizedAutoHideMs.value);
}

function show() {
  if (locked || !hasScrollableContent.value) return;
  isVisible.value = true;
  scheduleHide();
}

function onTrackPointerEnter(event: PointerEvent) {
  if (locked || event.pointerType === 'touch') return;
  hovering = true;
  show();
}

function onTrackPointerLeave(event: PointerEvent) {
  if (event.pointerType === 'touch') return;
  hovering = false;
  scheduleHide();
}

function setNativeScrollbarHidden(hidden: boolean) {
  if (hidden && releaseNativeHiding === undefined) {
    releaseNativeHiding = acquireNativeScrollbarHiding();
    return;
  }
  if (!hidden && releaseNativeHiding !== undefined) {
    releaseNativeHiding();
    releaseNativeHiding = undefined;
  }
}

function setInstantScroll(instant: boolean) {
  if (!scrollElement) return;
  if (instant) {
    if (previousScrollBehavior === undefined) {
      previousScrollBehavior = scrollElement.style.getPropertyValue('scroll-behavior');
      previousBehaviorPriority = scrollElement.style.getPropertyPriority('scroll-behavior');
    }
    scrollElement.style.setProperty('scroll-behavior', 'auto');
    return;
  }

  if (previousScrollBehavior === undefined) return;
  if (previousScrollBehavior) {
    scrollElement.style.setProperty(
      'scroll-behavior',
      previousScrollBehavior,
      previousBehaviorPriority,
    );
  } else scrollElement.style.removeProperty('scroll-behavior');
  previousScrollBehavior = undefined;
}

function setScrollTop(top: number) {
  if (!scrollElement) return;
  const nextTop = Math.max(0, top);
  if (isDocumentScrollElement(scrollElement)) {
    try {
      window.scrollTo({ top: nextTop, left: 0, behavior: 'auto' });
    } catch {
      // Some non-browser renderers do not implement window.scrollTo.
    }
  }
  scrollElement.scrollTop = nextTop;
}

function onPointerDown(event: PointerEvent) {
  const thumb = thumbElement.value;
  if (locked || !thumb || event.button !== 0 || dragging.value) return;
  const rect = thumb.getBoundingClientRect();
  if (event.clientY < rect.top || event.clientY > rect.bottom) return;

  event.preventDefault();
  event.stopPropagation();
  dragging.value = true;
  activePointer = event.pointerId;
  dragOffset.value = event.clientY - rect.top;
  setInstantScroll(true);
  thumb.setPointerCapture?.(event.pointerId);
  show();
}

function onPointerMove(event: PointerEvent) {
  if (!dragging.value || !scrollElement || event.pointerId !== activePointer) return;
  const metrics = readMetrics();
  const trackRect = getTrackRect();
  const maxThumbTop = Math.max(metrics.trackHeight - metrics.thumbHeight, 0);
  if (maxThumbTop <= 0) return;

  const nextThumbTop = Math.min(
    Math.max(event.clientY - trackRect.top - dragOffset.value, 0),
    maxThumbTop,
  );
  setScrollTop((nextThumbTop / maxThumbTop) * metrics.maxScroll);
  update();
  show();
}

function releaseDrag() {
  if (activePointer === undefined) return;
  const pointer = activePointer;
  activePointer = undefined;
  dragging.value = false;
  setInstantScroll(false);
  if (thumbElement.value?.hasPointerCapture?.(pointer)) {
    thumbElement.value.releasePointerCapture(pointer);
  }
}

function finishPointer(event: PointerEvent) {
  if (event.pointerId !== activePointer) return;
  releaseDrag();
  refresh();
}

function onTrackPointerDown(event: PointerEvent) {
  if (locked || event.button !== 0 || !scrollElement) return;
  const metrics = readMetrics();
  const trackRect = getTrackRect();
  const maxThumbTop = Math.max(metrics.trackHeight - metrics.thumbHeight, 0);
  if (maxThumbTop <= 0) return;

  event.preventDefault();
  const nextThumbTop = Math.min(
    Math.max(event.clientY - trackRect.top - metrics.thumbHeight / 2, 0),
    maxThumbTop,
  );
  setScrollTop((nextThumbTop / maxThumbTop) * metrics.maxScroll);
  update();
  show();
}

function refresh() {
  if (locked || nativeOnly.value) return;
  update();
  show();
}

function onLockChange(next: boolean) {
  locked = next;
  if (!locked) {
    refresh();
    return;
  }
  releaseDrag();
  hovering = false;
  isVisible.value = false;
  if (hideTimer !== undefined) window.clearTimeout(hideTimer);
  hideTimer = undefined;
}

watch(() => props.refreshKey, refresh, { flush: 'post' });
watch(
  () => props.hideNative,
  (hideNative) => {
    if (!nativeOnly.value) setNativeScrollbarHidden(hideNative);
  },
);

function startScrollbar() {
  scrollElement = resolveScrollElement();
  setNativeScrollbarHidden(props.hideNative);
  stopObservingLayout = observeScrollbarLayout(refresh, onLockChange);
  refresh();
  window.addEventListener('scroll', refresh, { passive: true });
  window.addEventListener('resize', refresh);
  window.addEventListener('keydown', show);
}

function stopScrollbar() {
  releaseDrag();
  locked = false;
  hovering = false;
  isVisible.value = false;
  if (hideTimer !== undefined) window.clearTimeout(hideTimer);
  stopObservingLayout?.();
  window.removeEventListener('scroll', refresh);
  window.removeEventListener('resize', refresh);
  window.removeEventListener('keydown', show);
  setNativeScrollbarHidden(false);
  scrollElement = null;
}

onMounted(() => {
  embedded.value = prefersNativeDocumentScrollbar();
  watch(
    nativeOnly,
    (native, _, onCleanup) => {
      if (native) return;
      startScrollbar();
      onCleanup(stopScrollbar);
    },
    { immediate: true, flush: 'post' },
  );
});
</script>

<template>
  <div
    ref="trackElement"
    v-bind="nativeOnly ? { ...forwardedAttrs, hidden: true } : forwardedAttrs"
    :class="[classes, attrs.class]"
    :style="[attrs.style, scrollbarStyle]"
    :data-visible="isVisible && hasScrollableContent ? 'true' : 'false'"
    :data-native-only="nativeOnly || undefined"
    :data-hide-native="props.hideNative && !nativeOnly ? 'true' : 'false'"
    aria-hidden="true"
    @pointerdown="onTrackPointerDown"
    @pointerenter="onTrackPointerEnter"
    @pointerleave="onTrackPointerLeave"
  >
    <div
      ref="thumbElement"
      class="ui-scrollbar__thumb"
      :style="thumbStyle"
      @pointerdown.stop="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="finishPointer"
      @pointercancel="finishPointer"
      @lostpointercapture="finishPointer"
    />
  </div>
</template>
