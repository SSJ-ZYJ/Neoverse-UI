<script setup lang="ts">
import { type ImagePreviewProps, UiButton, UiImagePreview } from '@neoverse-ui/vue';
import { shallowRef } from 'vue';

const props = defineProps<{ preview: ImagePreviewProps; triggerLabel: string }>();
const emit = defineEmits<{ 'update:open': [open: boolean] }>();
const thumb = shallowRef<HTMLImageElement | null>(null);

function openPreview(event: MouseEvent) {
  // WebKit does not focus a clicked button. Give the modal the same return
  // target as the thumbnail flight without scrolling the measured source.
  if (event.currentTarget instanceof HTMLElement)
    event.currentTarget.focus({ preventScroll: true });
  emit('update:open', true);
}
</script>

<template>
  <div class="mx-auto grid w-full max-w-container-sm justify-items-center gap-4">
    <UiButton
      type="button"
      surface="none"
      variant="ghost"
      class="relative block h-auto min-h-0 w-full max-w-64 cursor-zoom-in overflow-hidden rounded-control p-0"
      :aria-label="props.triggerLabel"
      data-contract-image-preview-trigger
      @click="openPreview"
    >
      <img
        ref="thumb"
        :src="props.preview.src"
        alt=""
        class="block aspect-video w-full object-cover"
      >
    </UiButton>
    <UiImagePreview
      v-bind="props.preview"
      :origin="thumb"
      @update:open="emit('update:open', $event)"
    />
  </div>
</template>
