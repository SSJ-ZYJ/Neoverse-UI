<script setup lang="ts">
import { UiButton, UiSkeleton, UiSurface } from '@neoverse-ui/vue';
import { appCopy, type Locale, localize, localized } from '../../content/playground-content';
import type { PreviewLayout } from './preview-layout';

defineProps<{ layout: PreviewLayout; locale: Locale; failed?: boolean }>();
const unavailable = localized('The preview could not load.', '预览加载失败。');
const retry = localized('Reload preview', '重新加载预览');
function reload() {
  window.location.reload();
}
</script>

<template>
  <UiSurface
    v-if="failed"
    surface="auto"
    content-overflow="visible"
    data-neoverse-surface-hover="static"
    class="playground-startup__specimen-box"
  >
    <p role="status" class="text-body-sm text-secondary">{{ localize(unavailable, locale) }}</p>
    <UiButton variant="secondary" @click="reload">{{ localize(retry, locale) }}</UiButton>
  </UiSurface>
  <template v-else>
    <p role="status" class="sr-only">{{ localize(appCopy.loadingPreview, locale) }}</p>
    <div class="playground-preview-skeleton" :data-preview-shape="layout.shape" aria-hidden="true">
      <UiSkeleton v-for="n in layout.blocks" :key="n" variant="rect" effect="pulse" />
    </div>
  </template>
</template>
