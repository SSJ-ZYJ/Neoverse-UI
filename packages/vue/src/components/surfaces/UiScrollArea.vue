<!-- biome-ignore-all lint/a11y/noNoninteractiveTabindex: Scroll viewports must be keyboard focusable and labeled. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import type { ScrollAreaProps } from '../../types';
import UiSurface from './UiSurface.vue';

const props = withDefaults(defineProps<ScrollAreaProps>(), {
  orientation: 'vertical',
  maxHeight: undefined,
  ariaLabel: undefined,
});
const emit = defineEmits<{ scroll: [event: Event] }>();
const headerId = useId();
const label = computed(() => props.ariaLabel?.trim());

const viewportRef = ref<HTMLElement | null>(null);
const contentRef = ref<HTMLElement | null>(null);
const atBlockStart = ref(true);
const atBlockEnd = ref(true);
const atInlineStart = ref(true);
const atInlineEnd = ref(true);
let observer: ResizeObserver | undefined;

function update() {
  const viewport = viewportRef.value;
  if (viewport === null) return;
  const { orientation } = props;
  atBlockStart.value = orientation === 'horizontal' || viewport.scrollTop <= 1;
  atBlockEnd.value =
    orientation === 'horizontal' ||
    viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop <= 1;
  if (orientation === 'vertical') {
    atInlineStart.value = true;
    atInlineEnd.value = true;
  } else {
    // RTL scroll offsets are negative when moving away from inline-start.
    const rtl = getComputedStyle(viewport).direction === 'rtl';
    const offset = rtl ? -viewport.scrollLeft : viewport.scrollLeft;
    atInlineStart.value = offset <= 1;
    atInlineEnd.value = viewport.scrollWidth - viewport.clientWidth - offset <= 1;
  }
}

function onScroll(event: Event) {
  update();
  emit('scroll', event);
}

onMounted(() => {
  const viewport = viewportRef.value;
  const content = contentRef.value;
  if (viewport === null || content === null) return;
  const updateLayout = () => {
    viewport.style.setProperty(
      '--ui-scroll-edge-vertical-rail',
      `${viewport.offsetWidth - viewport.clientWidth}px`,
    );
    viewport.style.setProperty(
      '--ui-scroll-edge-horizontal-rail',
      `${viewport.offsetHeight - viewport.clientHeight}px`,
    );
    update();
  };
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(updateLayout);
    observer.observe(viewport);
    observer.observe(content);
  }
  updateLayout();
});

onBeforeUnmount(() => {
  observer?.disconnect();
});

watch(() => props.orientation, update, { flush: 'post' });
</script>

<template>
  <UiSurface
    class="ui-scroll-area"
    surface="auto"
    :style="props.maxHeight ? { maxBlockSize: props.maxHeight } : undefined"
    :data-orientation="props.orientation"
    :data-at-block-start="atBlockStart ? 'true' : 'false'"
    :data-at-block-end="atBlockEnd ? 'true' : 'false'"
    :data-at-inline-start="atInlineStart ? 'true' : 'false'"
    :data-at-inline-end="atInlineEnd ? 'true' : 'false'"
  >
    <div v-if="$slots.header" :id="headerId" class="ui-scroll-area__header">
      <slot name="header" />
    </div>
    <section
      ref="viewportRef"
      class="ui-scroll-area__viewport scrollbar-immersive"
      tabindex="0"
      :aria-label="label || 'Scroll area'"
      :aria-labelledby="!label && $slots.header ? headerId : undefined"
      @scroll="onScroll"
    >
      <div ref="contentRef" class="ui-scroll-area__body">
        <div class="ui-scroll-area__content">
          <slot />
        </div>
        <span
          class="ui-scroll-area__shadow ui-scroll-area__shadow--block-start"
          aria-hidden="true"
        />
        <span class="ui-scroll-area__shadow ui-scroll-area__shadow--block-end" aria-hidden="true" />
        <span
          class="ui-scroll-area__shadow ui-scroll-area__shadow--inline-start"
          aria-hidden="true"
        />
        <span
          class="ui-scroll-area__shadow ui-scroll-area__shadow--inline-end"
          aria-hidden="true"
        />
      </div>
    </section>
  </UiSurface>
</template>
