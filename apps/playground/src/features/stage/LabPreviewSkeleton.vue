<script setup lang="ts">
import { UiSkeleton } from '@neoverse-ui/vue';
import { appCopy, type Locale, localize } from '../../content/playground-content';
import LabPreviewError from './LabPreviewError.vue';
import type { PreviewLayout } from './preview-layout';

defineProps<{ layout: PreviewLayout; locale: Locale; failed?: boolean }>();
</script>

<template>
  <LabPreviewError v-if="failed" :locale="locale" />
  <template v-else>
    <p role="status" class="sr-only">{{ localize(appCopy.loadingPreview, locale) }}</p>
    <div class="playground-preview-skeleton" :data-preview-shape="layout.shape" aria-hidden="true">
      <UiSkeleton v-for="n in layout.blocks" :key="n" variant="rect" effect="pulse" />
    </div>
  </template>
</template>
