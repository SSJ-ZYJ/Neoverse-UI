<script setup lang="ts">
import { clampSplitPaneSize, splitPaneLayoutStyle } from '@neoverse-ui/tokens';
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue';
import type { SplitPaneProps } from '../../types/layout';

const props = withDefaults(defineProps<SplitPaneProps>(), {
  defaultSize: 50,
  minPrimary: 15,
  minSecondary: 15,
  step: 2,
  orientation: 'horizontal',
  disabled: false,
  ariaLabel: 'Resize panes',
});

const emit = defineEmits<{
  'update:modelValue': [size: number];
  reset: [size: number];
}>();

defineSlots<{
  primary: () => unknown;
  secondary: () => unknown;
}>();

const primaryId = `${useId()}-primary`;
const rootRef = ref<HTMLElement | null>(null);
const dragging = ref(false);
let activePointerId: number | null = null;

const internalSize = ref(
  clampSplitPaneSize(props.modelValue ?? props.defaultSize, props.minPrimary, props.minSecondary),
);

watch(
  () => [props.modelValue, props.minPrimary, props.minSecondary] as const,
  ([value, minPrimary, minSecondary]) => {
    if (value !== undefined) {
      internalSize.value = clampSplitPaneSize(value, minPrimary, minSecondary);
    } else {
      internalSize.value = clampSplitPaneSize(internalSize.value, minPrimary, minSecondary);
    }
  },
);

const currentSize = computed(() =>
  clampSplitPaneSize(
    props.modelValue === undefined ? internalSize.value : props.modelValue,
    props.minPrimary,
    props.minSecondary,
  ),
);

const layoutStyle = computed(() =>
  splitPaneLayoutStyle(currentSize.value, props.minPrimary, props.minSecondary),
);

function commitSize(next: number): number {
  const previous = currentSize.value;
  const clamped = clampSplitPaneSize(next, props.minPrimary, props.minSecondary);
  if (props.modelValue === undefined) internalSize.value = clamped;
  if (clamped !== previous) emit('update:modelValue', clamped);
  return clamped;
}

function resetSize(): void {
  if (props.disabled) return;
  const restored = commitSize(props.defaultSize);
  emit('reset', restored);
}

function isRtl(): boolean {
  const root = rootRef.value;
  if (!root || typeof getComputedStyle !== 'function') return false;
  return getComputedStyle(root).direction === 'rtl';
}

function updateFromPointer(event: PointerEvent): void {
  const root = rootRef.value;
  if (!root) return;
  const rect = root.getBoundingClientRect();
  if (props.orientation === 'vertical') {
    if (rect.height <= 0) return;
    commitSize(((event.clientY - rect.top) / rect.height) * 100);
    return;
  }
  if (rect.width <= 0) return;
  const offset = isRtl() ? rect.right - event.clientX : event.clientX - rect.left;
  commitSize((offset / rect.width) * 100);
}

function stopDragging(target?: Element | null): void {
  if (activePointerId !== null && target && 'releasePointerCapture' in target) {
    try {
      if ((target as HTMLElement).hasPointerCapture?.(activePointerId)) {
        (target as HTMLElement).releasePointerCapture(activePointerId);
      }
    } catch {
      // Ignore release errors when the pointer was already lost.
    }
  }
  activePointerId = null;
  dragging.value = false;
}

function onPointerDown(event: PointerEvent): void {
  if (props.disabled || (event.pointerType === 'mouse' && event.button !== 0)) return;
  const handle = event.currentTarget as HTMLElement | null;
  activePointerId = event.pointerId;
  dragging.value = true;
  handle?.focus({ preventScroll: true });
  try {
    handle?.setPointerCapture?.(event.pointerId);
  } catch {
    // Environments without full pointer capture still receive pointer moves on the target.
  }
  updateFromPointer(event);
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging.value || props.disabled) return;
  if (activePointerId !== null && event.pointerId !== activePointerId) return;
  updateFromPointer(event);
}

function onPointerUp(event: PointerEvent): void {
  if (!dragging.value) return;
  stopDragging(event.currentTarget as Element | null);
}

function onKeyDown(event: KeyboardEvent): void {
  if (props.disabled) return;
  const stepAmount = event.shiftKey ? props.step * 5 : props.step;
  const horizontal = props.orientation === 'horizontal';
  let next: number | undefined;

  if (horizontal && event.key === 'ArrowLeft') {
    next = currentSize.value + (isRtl() ? stepAmount : -stepAmount);
  } else if (horizontal && event.key === 'ArrowRight') {
    next = currentSize.value + (isRtl() ? -stepAmount : stepAmount);
  } else if (!horizontal && event.key === 'ArrowUp') {
    next = currentSize.value - stepAmount;
  } else if (!horizontal && event.key === 'ArrowDown') {
    next = currentSize.value + stepAmount;
  } else if (event.key === 'PageUp') {
    next = currentSize.value - props.step * 5;
  } else if (event.key === 'PageDown') {
    next = currentSize.value + props.step * 5;
  } else if (event.key === 'Home') {
    next = props.minPrimary;
  } else if (event.key === 'End') {
    next = 100 - props.minSecondary;
  } else if (event.key === 'Enter') {
    event.preventDefault();
    resetSize();
    return;
  }

  if (next !== undefined) {
    event.preventDefault();
    commitSize(next);
  }
}

onBeforeUnmount(() => stopDragging(null));
</script>

<template>
  <div
    ref="rootRef"
    class="ui-split-pane"
    :class="{ 'ui-split-pane--vertical': props.orientation === 'vertical' }"
    :data-dragging="dragging ? 'true' : undefined"
    :data-disabled="props.disabled ? 'true' : undefined"
    :data-nv-split-stack-below="props.stackBelow"
    :data-nv-layout-responsive="props.responsiveTo === 'container' ? 'container' : undefined"
    :style="layoutStyle"
  >
    <div :id="primaryId" class="ui-split-pane__pane" data-pane="primary">
      <slot name="primary" />
    </div>
    <!-- biome-ignore lint/a11y/useSemanticElements: WAI-ARIA window splitter is a focusable interactive separator hosting a grip indicator, not a void <hr>. -->
    <div
      class="ui-split-pane__handle"
      role="separator"
      :tabindex="props.disabled ? -1 : 0"
      :aria-orientation="props.orientation === 'vertical' ? 'horizontal' : 'vertical'"
      :aria-valuemin="props.minPrimary"
      :aria-valuemax="100 - props.minSecondary"
      :aria-valuenow="Math.round(currentSize)"
      :aria-label="props.ariaLabel"
      :aria-controls="primaryId"
      :aria-disabled="props.disabled ? 'true' : undefined"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @lostpointercapture="onPointerUp"
      @dblclick="resetSize"
      @keydown="onKeyDown"
    >
      <span class="ui-split-pane__grip" aria-hidden="true" />
    </div>
    <div class="ui-split-pane__pane" data-pane="secondary">
      <slot name="secondary" />
    </div>
  </div>
</template>
