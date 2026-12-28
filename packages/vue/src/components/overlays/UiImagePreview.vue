<script setup lang="ts">
import { createImagePreviewHandoff, installFocusModality } from '@neoverse-ui/overlay-runtime';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ImagePreviewProps } from '../../types';
import UiSurface from '../surfaces/UiSurface.vue';

const props = withDefaults(defineProps<ImagePreviewProps>(), {
  open: undefined,
  defaultOpen: false,
  minScale: 0.5,
  maxScale: 4,
  step: 0.5,
  closeLabel: 'Close preview',
  zoomInLabel: 'Zoom in',
  zoomOutLabel: 'Zoom out',
  resetLabel: 'Reset zoom',
});
const emit = defineEmits<{ 'update:open': [value: boolean] }>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const stageRef = ref<HTMLElement | null>(null);
const imageRef = ref<HTMLImageElement | null>(null);
const internalOpen = ref(props.defaultOpen);
const resolvedOpen = computed(() => props.open ?? internalOpen.value);
const scale = ref(1);
const offset = ref({ x: 0, y: 0 });
const dragging = ref(false);
const pinching = ref(false);
const pointers = new Map<number, { x: number; y: number }>();
let pinchDistance = 0;
let pinchScale = 1;
let gestureMoved = false;
let dragStart = { x: 0, y: 0, offsetX: 0, offsetY: 0 };
const panStep = 24;
const handoff = createImagePreviewHandoff();

const zoomPercent = computed(() => Math.round(scale.value * 100));
const canZoomIn = computed(() => scale.value < props.maxScale);
const canZoomOut = computed(() => scale.value > props.minScale);

function setOpen(value: boolean) {
  if (props.open === undefined) internalOpen.value = value;
  emit('update:open', value);
}

function clampScale(value: number) {
  return Math.min(props.maxScale, Math.max(props.minScale, value));
}

function reset() {
  scale.value = 1;
  offset.value = { x: 0, y: 0 };
}

function imageFit() {
  const stage = stageRef.value;
  const image = imageRef.value;
  if (stage === null || image === null || image.naturalWidth === 0) return null;
  const styles = getComputedStyle(stage);
  const paddingInline =
    (Number.parseFloat(styles.paddingInlineStart) || 0) +
    (Number.parseFloat(styles.paddingInlineEnd) || 0);
  const paddingBlock =
    (Number.parseFloat(styles.paddingBlockStart) || 0) +
    (Number.parseFloat(styles.paddingBlockEnd) || 0);
  const contentWidth = Math.max(1, stage.clientWidth - paddingInline);
  const contentHeight = Math.max(1, stage.clientHeight - paddingBlock);
  const fit = Math.min(1, contentWidth / image.naturalWidth, contentHeight / image.naturalHeight);
  return {
    width: image.naturalWidth * fit,
    height: image.naturalHeight * fit,
    contentWidth,
    contentHeight,
  };
}

function clampOffset() {
  const fit = imageFit();
  if (fit === null || scale.value <= 1) {
    offset.value = { x: 0, y: 0 };
    return;
  }
  const maxX = (fit.width * (scale.value - 1)) / 2;
  const maxY = (fit.height * (scale.value - 1)) / 2;
  offset.value = {
    x: Math.min(maxX, Math.max(-maxX, offset.value.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.value.y)),
  };
}

function zoomAt(nextScale: number, clientX?: number, clientY?: number) {
  const bounded = clampScale(nextScale);
  if (bounded === scale.value) return;
  handoff.settle();
  const stage = stageRef.value;
  if (stage !== null) {
    const rect = stage.getBoundingClientRect();
    const centerX = (clientX ?? rect.left + rect.width / 2) - rect.left - rect.width / 2;
    const centerY = (clientY ?? rect.top + rect.height / 2) - rect.top - rect.height / 2;
    const ratio = bounded / scale.value;
    offset.value = {
      x: offset.value.x - centerX * (ratio - 1),
      y: offset.value.y - centerY * (ratio - 1),
    };
  }
  scale.value = bounded;
  clampOffset();
}

function zoomBy(direction: number) {
  zoomAt(scale.value + direction * props.step);
}

function onWheel(event: WheelEvent) {
  event.preventDefault();
  zoomAt(scale.value * Math.exp(-event.deltaY * 0.0015), event.clientX, event.clientY);
}

function onDoubleClick(event: MouseEvent) {
  if (scale.value > 1) {
    reset();
    return;
  }
  zoomAt(2, event.clientX, event.clientY);
}

function pointerDistance() {
  const [first, second] = [...pointers.values()];
  if (first === undefined || second === undefined) return 0;
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function onPointerDown(event: PointerEvent) {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  if (pointers.size === 0) gestureMoved = false;
  handoff.settle();
  const target = event.target === imageRef.value ? imageRef.value : stageRef.value;
  target?.setPointerCapture?.(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size === 1) {
    dragStart = {
      x: event.clientX,
      y: event.clientY,
      offsetX: offset.value.x,
      offsetY: offset.value.y,
    };
    dragging.value = scale.value > 1;
  } else if (pointers.size === 2) {
    gestureMoved = true;
    pinchDistance = pointerDistance();
    pinchScale = scale.value;
    dragging.value = false;
    pinching.value = true;
  }
}

function onPointerMove(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size === 2) {
    const distance = pointerDistance();
    if (pinchDistance > 0 && distance > 0) {
      zoomAt(pinchScale * (distance / pinchDistance));
    }
    return;
  }
  const dx = event.clientX - dragStart.x;
  const dy = event.clientY - dragStart.y;
  if (Math.hypot(dx, dy) > 4) gestureMoved = true;
  if (!dragging.value || !gestureMoved) return;
  offset.value = {
    x: dragStart.offsetX + event.clientX - dragStart.x,
    y: dragStart.offsetY + event.clientY - dragStart.y,
  };
  clampOffset();
}

function onPointerUp(event: PointerEvent) {
  if (!pointers.delete(event.pointerId) || pointers.size > 1) return;
  pinching.value = false;
  pinchDistance = 0;
  if (pointers.size === 0) {
    dragging.value = false;
    return;
  }
  const remaining = pointers.values().next().value;
  if (remaining !== undefined) {
    dragStart = {
      x: remaining.x,
      y: remaining.y,
      offsetX: offset.value.x,
      offsetY: offset.value.y,
    };
    dragging.value = scale.value > 1;
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === '+' || event.key === '=') {
    event.preventDefault();
    zoomBy(1);
    return;
  }
  if (event.key === '-' || event.key === '_') {
    event.preventDefault();
    zoomBy(-1);
    return;
  }
  if (event.key === '0') {
    event.preventDefault();
    reset();
    return;
  }
  const step = event.shiftKey ? panStep * 3 : panStep;
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    offset.value = { ...offset.value, x: offset.value.x - step };
    clampOffset();
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    offset.value = { ...offset.value, x: offset.value.x + step };
    clampOffset();
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    offset.value = { ...offset.value, y: offset.value.y - step };
    clampOffset();
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    offset.value = { ...offset.value, y: offset.value.y + step };
    clampOffset();
  }
}

function syncDialog(value: boolean) {
  const dialog = dialogRef.value;
  const image = imageRef.value;
  if (dialog === null || image === null) return;
  if (value && !dialog.open) {
    pointers.clear();
    dragging.value = false;
    pinching.value = false;
    pinchDistance = 0;
    reset();
  }
  return handoff.sync(dialog, image, props.origin, value);
}

function requestClose() {
  if (!resolvedOpen.value) return;
  setOpen(false);
}

function onNativeClose() {
  if (dialogRef.value?.open) return;
  handoff.clear();
  if (resolvedOpen.value) setOpen(false);
}

function onBackdropClick(event: MouseEvent) {
  if (
    event.target === dialogRef.value ||
    (event.target === stageRef.value && !gestureMoved) ||
    (event.target instanceof HTMLElement &&
      event.target.classList.contains('ui-image-preview__footer'))
  ) {
    requestClose();
  }
}

watch(
  () => (resolvedOpen.value ? props.src : null),
  (source, _, onCleanup) => {
    const cancelClose = syncDialog(source !== null);
    if (cancelClose) onCleanup(cancelClose);
  },
  { flush: 'post' },
);

watch(
  () => props.src,
  () => {
    reset();
  },
);

onMounted(() => {
  installFocusModality(dialogRef.value?.ownerDocument);
  syncDialog(resolvedOpen.value);
});

onBeforeUnmount(() => {
  handoff.clear();
  const dialog = dialogRef.value;
  if (dialog?.open) dialog.close();
});
</script>

<template>
  <dialog
    ref="dialogRef"
    class="ui-image-preview"
    :aria-label="props.alt"
    @cancel.prevent="requestClose"
    @close="onNativeClose"
    @click="onBackdropClick"
    @keydown="onKeydown"
  >
    <div class="ui-image-preview__scrim" data-neoverse-image-preview-scrim aria-hidden="true" />
    <div
      ref="stageRef"
      class="ui-image-preview__stage"
      role="application"
      :data-dragging="dragging ? '' : undefined"
      :data-pinching="pinching ? '' : undefined"
      @wheel.prevent="onWheel"
      @dblclick="onDoubleClick"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @lostpointercapture="onPointerUp"
    >
      <img
        :key="props.src"
        ref="imageRef"
        class="ui-image-preview__image"
        :src="props.src"
        :alt="props.alt"
        :style="{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})` }"
        draggable="false"
        @load="clampOffset"
      >
    </div>

    <div class="ui-image-preview__footer">
      <UiSurface
        surface="glass-elevated"
        class="ui-image-preview__toolbar"
        data-neoverse-glass-edge-pass="css"
      >
        <button
          class="ui-image-preview__button"
          type="button"
          :aria-label="props.zoomOutLabel"
          :title="props.zoomOutLabel"
          :disabled="!canZoomOut"
          @click="zoomBy(-1)"
        >
          <svg class="ui-image-preview__glyph" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14" />
          </svg>
        </button>
        <span class="ui-image-preview__zoom">{{ zoomPercent }}%</span>
        <button
          class="ui-image-preview__button"
          type="button"
          :aria-label="props.zoomInLabel"
          :title="props.zoomInLabel"
          :disabled="!canZoomIn"
          @click="zoomBy(1)"
        >
          <svg class="ui-image-preview__glyph" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
        <button
          class="ui-image-preview__button"
          type="button"
          :aria-label="props.resetLabel"
          :title="props.resetLabel"
          @click="reset"
        >
          <svg class="ui-image-preview__glyph" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 12a9 9 0 1 1 2.6 6.4M3 12V6m0 6h6" />
          </svg>
        </button>
        <button
          class="ui-image-preview__button"
          type="button"
          :aria-label="props.closeLabel"
          :title="props.closeLabel"
          @click="requestClose"
        >
          <svg class="ui-image-preview__glyph" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </UiSurface>
      <p v-if="props.caption" class="ui-image-preview__caption">{{ props.caption }}</p>
    </div>
  </dialog>
</template>
