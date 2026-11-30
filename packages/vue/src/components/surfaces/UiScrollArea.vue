<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ScrollAreaProps } from '../../types';

const props = withDefaults(defineProps<ScrollAreaProps>(), {
  orientation: 'vertical',
  maxHeight: undefined,
  ariaLabel: undefined,
});
const emit = defineEmits<{ scroll: [event: Event] }>();

const viewportRef = ref<HTMLElement | null>(null);
const atStart = ref(true);
const atEnd = ref(false);
let observer: ResizeObserver | undefined;

function update() {
  const viewport = viewportRef.value;
  if (viewport === null) return;
  atStart.value = viewport.scrollTop <= 0 && viewport.scrollLeft <= 0;
  atEnd.value =
    viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 1 &&
    viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 1;
}

function onScroll(event: Event) {
  update();
  emit('scroll', event);
}

onMounted(() => {
  const viewport = viewportRef.value;
  if (viewport === null) return;
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(update);
    observer.observe(viewport);
    if (viewport.firstElementChild !== null) observer.observe(viewport.firstElementChild);
  }
  update();
});

onBeforeUnmount(() => {
  observer?.disconnect();
});

watch(
  () => [props.orientation, props.maxHeight] as const,
  () => {
    void nextTick().then(update);
  },
);
</script>

<template>
  <div
    class="ui-scroll-area"
    :data-orientation="props.orientation"
    :data-at-start="atStart ? 'true' : 'false'"
    :data-at-end="atEnd ? 'true' : 'false'"
  >
    <section
      ref="viewportRef"
      class="ui-scroll-area__viewport"
      :aria-label="props.ariaLabel"
      :style="props.maxHeight ? { maxBlockSize: props.maxHeight } : undefined"
      @scroll="onScroll"
    >
      <div v-if="$slots.header" class="ui-scroll-area__header">
        <slot name="header" />
      </div>
      <div class="ui-scroll-area__content">
        <slot />
      </div>
    </section>
    <span class="ui-scroll-area__shadow ui-scroll-area__shadow--start" aria-hidden="true" />
    <span class="ui-scroll-area__shadow ui-scroll-area__shadow--end" aria-hidden="true" />
  </div>
</template>
