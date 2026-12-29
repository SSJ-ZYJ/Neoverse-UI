<script setup lang="ts">
import { UiCard, UiScrollbar, UiSurface } from '@neoverse-ui/vue';
import { ref } from 'vue';
import { localize, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import { scrollbarItems, scrollbarViewportAttrs } from './scrollbar-items';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.scrollbar;
const viewport = ref<HTMLElement | null>(null);
</script>

<template>
  <UiCard as="article" class="grid min-h-0 content-start gap-3 p-5" data-scrollbar-preview-card>
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h3 class="text-label font-label text-primary">
          {{ localize(copy.preview.viewportLabel, props.locale) }}
        </h3>
        <p class="mt-1 text-caption text-secondary">
          {{ localize(copy.preview.viewportHint, props.locale) }}
        </p>
      </div>
      <code class="text-code text-muted">UiScrollbar orientation="both"</code>
    </div>

    <UiSurface surface="inset" class="relative min-w-0 rounded-control">
      <section
        ref="viewport"
        class="max-h-72 overflow-auto rounded-control p-2"
        v-bind="scrollbarViewportAttrs(props.locale)"
      >
        <ol class="grid min-w-[max(36rem,125%)] divide-y divide-subtle">
          <li
            v-for="item in scrollbarItems"
            :key="item.number"
            class="flex items-center gap-3 px-3 py-4"
          >
            <span class="text-code text-accent-primary">{{ item.number }}</span>
            <span class="text-label font-label text-primary">
              {{ localize(item.label, props.locale) }}
            </span>
            <span class="ms-auto text-caption text-secondary">
              {{ localize(item.detail, props.locale) }}
            </span>
          </li>
        </ol>
      </section>
      <UiScrollbar :target="viewport" orientation="both" />
    </UiSurface>
  </UiCard>
</template>
