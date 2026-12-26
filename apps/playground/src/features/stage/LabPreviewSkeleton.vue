<script setup lang="ts">
import { UiButton, UiSkeleton, UiSurface } from '@neoverse-ui/vue';
import { appCopy, type Locale, localize, localized } from '../../content/playground-content';

defineProps<{ canvas: 'docs' | 'stage'; locale: Locale; failed?: boolean }>();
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
    <div v-if="canvas === 'docs'" class="playground-startup__docs-stack" aria-hidden="true">
      <UiSurface
        v-for="card in 2"
        :key="card"
        surface="auto"
        content-overflow="visible"
        data-neoverse-surface-hover="static"
        class="playground-startup__docs-card"
      >
        <UiSkeleton
          variant="title"
          effect="pulse"
          :lines="1"
          width="34%"
          class="text-title-sm font-title"
        />
        <UiSkeleton effect="pulse" :lines="2" class="text-body-sm" />
        <div class="playground-startup__docs-grid">
          <UiSkeleton
            v-for="block in 2"
            :key="block"
            variant="rect"
            effect="pulse"
            class="playground-startup__block"
          />
        </div>
      </UiSurface>
    </div>
    <UiSurface
      v-else
      surface="auto"
      content-overflow="visible"
      data-neoverse-surface-hover="static"
      class="playground-startup__specimen-box"
      aria-hidden="true"
    >
      <UiSkeleton variant="title" effect="pulse" :lines="1" width="48%" class="text-title-sm" />
      <UiSkeleton variant="text" effect="pulse" :lines="1" width="74%" class="text-body-sm" />
    </UiSurface>
  </template>
</template>
