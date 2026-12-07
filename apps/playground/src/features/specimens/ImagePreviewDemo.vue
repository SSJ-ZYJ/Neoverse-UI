<script setup lang="ts">
import { type ImagePreviewProps, UiButton, UiImagePreview } from '@neoverse-ui/vue';
import { shallowRef } from 'vue';

const props = defineProps<{ preview: ImagePreviewProps; triggerLabel: string }>();
const emit = defineEmits<{ 'update:open': [open: boolean] }>();
const thumb = shallowRef<HTMLImageElement | null>(null);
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
      @click="emit('update:open', true)"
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
