<script setup lang="ts">
import { bindElementScrollbars } from '@neoverse-ui/overlay-runtime';
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { TerminalTranscriptProps } from '../../types';

const props = withDefaults(defineProps<TerminalTranscriptProps>(), {
  label: 'Terminal output',
  followTail: true,
  density: 'comfortable',
  live: 'polite',
});
const scroller = ref<HTMLElement | null>(null);
let unbindScrollbars: (() => void) | undefined;
let mutationObserver: MutationObserver | undefined;
let resizeObserver: ResizeObserver | undefined;
let shouldFollow = true;
let pending = false;
let measuredWidth = 0;
let measuredHeight = 0;

function atBottom(element: HTMLElement) {
  return element.scrollHeight - element.clientHeight - element.scrollTop <= 3;
}

function onScroll() {
  const element = scroller.value;
  if (!element) return;
  const resized = element.clientWidth !== measuredWidth || element.clientHeight !== measuredHeight;
  measuredWidth = element.clientWidth;
  measuredHeight = element.clientHeight;
  // Native scroll anchoring can fire before ResizeObserver during reflow.
  // Preserve an existing tail follower; readers still keep their scroll position.
  if (resized && shouldFollow) {
    syncTail();
    return;
  }
  shouldFollow = atBottom(element);
}

function onWheel(event: WheelEvent) {
  if (event.deltaY < 0) shouldFollow = false;
}

function onTouchMove() {
  shouldFollow = false;
}

function onKeydown(event: KeyboardEvent) {
  if ((event.target as HTMLElement).closest('input, textarea, [contenteditable="true"]')) return;
  if (['ArrowUp', 'PageUp', 'Home'].includes(event.key)) shouldFollow = false;
}

function syncTail() {
  if (!props.followTail || !shouldFollow || !scroller.value || pending) return;
  pending = true;
  void nextTick().then(() => {
    pending = false;
    if (props.followTail && shouldFollow && scroller.value) {
      scroller.value.scrollTop = scroller.value.scrollHeight;
    }
  });
}

watch(
  () => props.followTail,
  (value) => {
    if (value) syncTail();
  },
);

function observeChildren() {
  const element = scroller.value;
  if (!resizeObserver || !element) return;
  resizeObserver.disconnect();
  resizeObserver.observe(element);
  for (const child of element.children) resizeObserver.observe(child);
}

onMounted(() => {
  const element = scroller.value;
  if (!element) return;
  unbindScrollbars = bindElementScrollbars(element);
  measuredWidth = element.clientWidth;
  measuredHeight = element.clientHeight;
  if (props.followTail) element.scrollTop = element.scrollHeight;
  shouldFollow = atBottom(element);
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      measuredWidth = element.clientWidth;
      measuredHeight = element.clientHeight;
      syncTail();
    });
    observeChildren();
  }
  if (typeof MutationObserver !== 'undefined') {
    mutationObserver = new MutationObserver(() => {
      observeChildren();
      syncTail();
    });
    mutationObserver.observe(element, { childList: true, subtree: true, characterData: true });
  }
});

onBeforeUnmount(() => {
  unbindScrollbars?.();
  mutationObserver?.disconnect();
  resizeObserver?.disconnect();
});
</script>

<template>
  <section
    ref="scroller"
    class="ui-terminal-transcript"
    :data-density="props.density"
    :aria-label="props.label"
    @scroll.passive="onScroll"
    @wheel.passive="onWheel"
    @touchmove.passive="onTouchMove"
    @keydown="onKeydown"
  >
    <div role="log" :aria-live="props.live" aria-relevant="additions text" aria-atomic="false">
      <slot />
    </div>
  </section>
</template>
