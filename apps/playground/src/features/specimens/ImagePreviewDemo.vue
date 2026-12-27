<script setup lang="ts">
import { type ImagePreviewProps, UiButton, UiImagePreview, UiSurface } from '@neoverse-ui/vue';
import { shallowRef } from 'vue';
import fullImage from '../../assets/image-preview-sample.svg?no-inline';

const props = defineProps<{ preview: ImagePreviewProps; triggerLabel: string }>();
const emit = defineEmits<{ 'update:open': [open: boolean] }>();
const thumb = shallowRef<HTMLImageElement | null>(null);
const cold = new URLSearchParams(location.search).has('preview-fixture');
const source = shallowRef<string | undefined>(cold ? undefined : props.preview.src);

function openPreview() {
  source.value = cold ? `${fullImage}?preview-full` : props.preview.src;
  emit('update:open', true);
}

function removePreview() {
  source.value = undefined;
  emit('update:open', false);
}
</script>

<template>
  <div class="mx-auto grid w-full max-w-container-sm justify-items-center gap-4">
    <UiSurface
      v-if="cold"
      surface="glass-elevated"
      class="fixed inset-x-4 top-4 flex justify-center gap-2"
      data-contract-image-preview-header
    >
      <UiButton
        type="button"
        data-contract-image-preview-switch
        @click="source = props.preview.src"
      >
        Use thumbnail
      </UiButton>
      <UiButton type="button" data-contract-image-preview-remove @click="removePreview">
        Remove preview
      </UiButton>
    </UiSurface>
    <UiSurface
      surface="glass-elevated"
      class="grid w-full max-w-64"
      data-contract-image-preview-card
    >
      <UiButton
        type="button"
        surface="none"
        variant="ghost"
        class="relative block h-auto min-h-0 w-full cursor-zoom-in overflow-hidden rounded-control p-0"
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
    </UiSurface>
    <UiImagePreview
      v-if="source"
      v-bind="props.preview"
      :src="source"
      :origin="thumb"
      @update:open="emit('update:open', $event)"
    />
  </div>
</template>
