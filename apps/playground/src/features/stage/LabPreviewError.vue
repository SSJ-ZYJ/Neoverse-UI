<script setup lang="ts">
import { UiButton, UiSurface } from '@neoverse-ui/vue';
import { type Locale, localized } from '../../content/playground-content';

defineProps<{ locale: Locale }>();
const unavailable = localized('The preview could not load.', '预览加载失败。');
const retry = localized('Reload preview', '重新加载预览');
function reload() {
  window.location.reload();
}
</script>

<template>
  <UiSurface
    surface="auto"
    content-overflow="visible"
    data-neoverse-surface-hover="static"
    class="playground-startup__specimen-box"
  >
    <p role="status" class="text-body-sm text-secondary">{{ unavailable[locale] }}</p>
    <UiButton variant="secondary" @click="reload">{{ retry[locale] }}</UiButton>
  </UiSurface>
</template>
