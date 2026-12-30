<!-- biome-ignore-all lint/a11y/noNoninteractiveTabindex: Scroll-snap carousel viewport is keyboard focusable for arrow navigation. -->
<script setup lang="ts">
import { markPointerModality } from '@neoverse-ui/overlay-runtime';
import {
  clampCarouselIndex,
  getSurfaceClass,
  normalizeSlidesPerView,
  resolveCarouselPageCount,
  stepCarouselIndex,
} from '@neoverse-ui/tokens';
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, watch } from 'vue';
import type { CarouselProps } from '../../types/expansion';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CarouselProps>(), {
  defaultValue: 0,
  loop: false,
  orientation: 'horizontal',
  slidesPerView: 1,
  autoplay: false,
  interval: 5000,
  showControls: true,
  showIndicators: true,
  surface: 'auto',
  previousLabel: 'Previous slide',
  nextLabel: 'Next slide',
  slideLabel: 'Slide',
});

const emit = defineEmits<{
  'update:modelValue': [index: number];
  change: [index: number];
}>();

const attrs = useAttrs();
const viewportRef = ref<HTMLDivElement | null>(null);
const internalIndex = ref(
  clampCarouselIndex(props.defaultValue, props.items.length, props.loop, props.slidesPerView),
);
const hovered = ref(false);
const focused = ref(false);
let autoplayTimer: ReturnType<typeof setInterval> | undefined;
let viewportResize: ResizeObserver | undefined;
let targetOffset: number | undefined;
let scrolledIndex: number | undefined;

const perView = computed(() => normalizeSlidesPerView(props.slidesPerView));
const pageCount = computed(() => resolveCarouselPageCount(props.items.length, perView.value));
const activeIndex = computed(() =>
  clampCarouselIndex(
    props.modelValue ?? internalIndex.value,
    props.items.length,
    props.loop,
    perView.value,
  ),
);
const canGoPrevious = computed(() => pageCount.value > 1 && (props.loop || activeIndex.value > 0));
const canGoNext = computed(
  () => pageCount.value > 1 && (props.loop || activeIndex.value < pageCount.value - 1),
);
const frameSurfaceClass = computed(() =>
  props.surface === 'none' ? '' : getSurfaceClass(props.surface, 'panel'),
);
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function slideOffset(viewport: HTMLDivElement, index: number): number {
  const first = viewport.firstElementChild as HTMLElement | null;
  const slide = viewport.children.item(index) as HTMLElement | null;
  if (!first || !slide) return 0;
  // The first slide is the scroll origin, including in multi-slide RTL layouts.
  const axis = props.orientation === 'vertical' ? 'offsetTop' : 'offsetLeft';
  return slide[axis] - first[axis];
}

function scrollToSlide(index: number, instant = false): void {
  const viewport = viewportRef.value;
  if (!viewport || typeof viewport.scrollTo !== 'function') return;
  const offset = slideOffset(viewport, index);
  if (offset === targetOffset) return;
  targetOffset = offset;
  const behavior = instant || prefersReducedMotion() ? 'instant' : 'smooth';
  if (props.orientation === 'vertical') {
    viewport.scrollTo({ top: offset, behavior });
  } else {
    viewport.scrollTo({ left: offset, behavior });
  }
}

function commitIndex(nextRaw: number): void {
  if (pageCount.value <= 0) return;
  const previous = activeIndex.value;
  const next = clampCarouselIndex(nextRaw, props.items.length, props.loop, perView.value);
  if (props.modelValue === undefined) {
    internalIndex.value = next;
  }
  if (next !== previous) {
    emit('update:modelValue', next);
    emit('change', next);
  }
}

function step(delta: number): void {
  if (pageCount.value <= 1) return;
  const next = stepCarouselIndex(
    activeIndex.value,
    delta,
    props.items.length,
    props.loop,
    perView.value,
  );
  commitIndex(next);
}

function onViewportScroll(): void {
  const viewport = viewportRef.value;
  const last = pageCount.value - 1;
  if (!viewport || last <= 0) return;
  const position = props.orientation === 'vertical' ? viewport.scrollTop : viewport.scrollLeft;
  // A long smooth scroll crosses other pages. Only direct input can take it over.
  if (targetOffset !== undefined) {
    if (Math.abs(position - targetOffset) <= 1) targetOffset = undefined;
    return;
  }
  const stride = slideOffset(viewport, last) / last;
  if (!stride) return;
  const index = Math.max(0, Math.min(last, Math.round(position / stride)));
  if (index === activeIndex.value) return;
  scrolledIndex = index;
  commitIndex(index);
}

function onKeyDown(event: KeyboardEvent): void {
  const rtl =
    typeof window !== 'undefined' &&
    viewportRef.value !== null &&
    window.getComputedStyle(viewportRef.value).direction === 'rtl';

  if (props.orientation === 'horizontal' && event.key === 'ArrowRight') {
    event.preventDefault();
    step(rtl ? -1 : 1);
  } else if (props.orientation === 'horizontal' && event.key === 'ArrowLeft') {
    event.preventDefault();
    step(rtl ? 1 : -1);
  } else if (props.orientation === 'vertical' && event.key === 'ArrowDown') {
    event.preventDefault();
    step(1);
  } else if (props.orientation === 'vertical' && event.key === 'ArrowUp') {
    event.preventDefault();
    step(-1);
  } else if (event.key === 'Home') {
    event.preventDefault();
    commitIndex(0);
  } else if (event.key === 'End') {
    event.preventDefault();
    commitIndex(pageCount.value - 1);
  }
}

function markPointerFocus(event: PointerEvent): void {
  const target = event.currentTarget as HTMLElement;
  if (target === viewportRef.value) targetOffset = undefined;
  target.dataset.neoverseFocusOrigin = 'pointer';
  markPointerModality(target.ownerDocument);
}

function clearPointerFocus(event: FocusEvent): void {
  delete (event.currentTarget as HTMLElement).dataset.neoverseFocusOrigin;
}

function clearAutoplay(): void {
  if (autoplayTimer !== undefined) {
    clearInterval(autoplayTimer);
    autoplayTimer = undefined;
  }
}

function syncAutoplay(): void {
  clearAutoplay();
  if (
    !props.autoplay ||
    pageCount.value <= 1 ||
    hovered.value ||
    focused.value ||
    prefersReducedMotion() ||
    (typeof document !== 'undefined' && document.hidden)
  ) {
    return;
  }
  const delay = Math.max(1000, props.interval);
  autoplayTimer = setInterval(() => {
    if (activeIndex.value >= pageCount.value - 1 && !props.loop) {
      commitIndex(0);
    } else {
      step(1);
    }
  }, delay);
}

function onVisibilityChange(): void {
  syncAutoplay();
}

watch(
  [activeIndex, () => props.orientation],
  ([index]) => {
    if (index !== scrolledIndex) scrollToSlide(index);
    scrolledIndex = undefined;
  },
  { flush: 'post' },
);

watch(
  [() => props.autoplay, () => props.interval, () => props.loop, pageCount, hovered, focused],
  () => {
    syncAutoplay();
  },
);

onMounted(() => {
  if (activeIndex.value > 0) scrollToSlide(activeIndex.value, true);
  // Native smooth scrolling keeps its original pixel target across a reflow.
  // Once settled or interrupted by direct input, leave snapping to the browser.
  if (viewportRef.value && typeof ResizeObserver !== 'undefined') {
    viewportResize = new ResizeObserver(() => {
      if (targetOffset !== undefined) scrollToSlide(activeIndex.value);
    });
    viewportResize.observe(viewportRef.value);
  }
  syncAutoplay();
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }
});

onBeforeUnmount(() => {
  clearAutoplay();
  viewportResize?.disconnect();
  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', onVisibilityChange);
  }
});
</script>

<template>
  <section
    v-bind="forwardedAttrs"
    aria-roledescription="carousel"
    :aria-label="props.ariaLabel"
    :data-orientation="props.orientation"
    :class="['ui-carousel', attrs.class]"
    :style="attrs.style"
    @pointerenter="hovered = true"
    @pointerleave="hovered = false"
    @focusin="focused = true"
    @focusout="focused = false"
  >
    <div :class="['ui-carousel__frame', frameSurfaceClass]" :data-ui-radius="props.radius">
      <!-- biome-ignore lint/a11y/noStaticElementInteractions: Scroll-snap carousel viewport handles arrow, Home, and End navigation. -->
      <div
        ref="viewportRef"
        class="ui-carousel__viewport"
        tabindex="0"
        :style="{ '--ui-carousel-slides-per-view': String(perView) }"
        @scroll.passive="onViewportScroll"
        @wheel.passive="targetOffset = undefined"
        @keydown="onKeyDown"
        @pointerdown="markPointerFocus"
        @blur="clearPointerFocus"
      >
        <!-- biome-ignore lint/a11y/useSemanticElements: WAI-ARIA Carousel slides use role="group" with aria-roledescription="slide", not form <fieldset>. -->
        <div
          v-for="(item, index) in props.items"
          :key="item.id"
          class="ui-carousel__slide"
          role="group"
          aria-roledescription="slide"
          :aria-label="item.label ?? `${props.slideLabel} ${index + 1} of ${props.items.length}`"
          :data-active="index === activeIndex ? 'true' : undefined"
        >
          <slot name="slide" :item="item" :index="index" :active="index === activeIndex">
            <figure class="ui-carousel__figure">
              <img
                v-if="item.src"
                class="ui-carousel__image"
                :src="item.src"
                :alt="item.alt ?? item.label ?? ''"
              >
              <figcaption v-if="item.caption || item.label" class="ui-carousel__caption">
                {{ item.caption ?? item.label }}
              </figcaption>
            </figure>
          </slot>
        </div>
      </div>
    </div>

    <div
      v-if="(props.showControls || props.showIndicators) && pageCount > 1"
      class="ui-carousel__footer"
    >
      <nav
        v-if="props.showIndicators"
        class="ui-carousel__indicators"
        :aria-label="props.ariaLabel"
      >
        <button
          v-for="page in pageCount"
          :key="page"
          type="button"
          class="ui-carousel__dot"
          :aria-label="`${props.slideLabel} ${page}`"
          :aria-current="page - 1 === activeIndex ? 'true' : undefined"
          @pointerdown="markPointerFocus"
          @blur="clearPointerFocus"
          @click="commitIndex(page - 1)"
        />
      </nav>

      <div v-if="props.showControls" class="ui-carousel__controls">
        <button
          type="button"
          class="ui-carousel__control"
          :aria-label="props.previousLabel"
          :disabled="!canGoPrevious"
          @pointerdown="markPointerFocus"
          @blur="clearPointerFocus"
          @click="step(-1)"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10 3.5L5.5 8 10 12.5" />
          </svg>
        </button>
        <button
          type="button"
          class="ui-carousel__control"
          :aria-label="props.nextLabel"
          :disabled="!canGoNext"
          @pointerdown="markPointerFocus"
          @blur="clearPointerFocus"
          @click="step(1)"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M6 3.5L10.5 8 6 12.5" />
          </svg>
        </button>
      </div>
    </div>
  </section>
</template>
