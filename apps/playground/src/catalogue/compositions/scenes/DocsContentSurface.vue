<script setup lang="ts">
import { UiBadge, UiButton, UiDivider, UiGrid, UiStack, UiSurface } from '@neoverse-ui/vue';
import { localize, moduleCopy } from '../../../content/playground-content';
import type { LabModuleProps } from '../../../features/catalogue/types';
import LabIcon from '../../../features/workspace/LabIcon.vue';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.composition;
</script>

<template>
  <UiSurface as="article" surface="auto" class="p-4" data-composition-surface>
    <UiStack :gap="4">
      <UiStack as="header" :gap="2" class="max-w-container-lg items-start">
        <UiBadge size="sm">
          {{ localize(copy.scenes.docsContentSurface.eyebrow, props.locale) }}
        </UiBadge>
        <h4 class="text-heading font-heading leading-heading tracking-heading text-primary">
          {{ localize(copy.scenes.docsContentSurface.title, props.locale) }}
        </h4>
        <p class="text-body text-secondary">
          {{ localize(copy.scenes.docsContentSurface.body, props.locale) }}
        </p>
      </UiStack>

      <UiGrid :columns="{ base: 1, md: 2 }" :gap="3">
        <p class="text-body text-secondary">
          {{ localize(copy.scenes.docsContentSurface.detail, props.locale) }}
        </p>
        <UiSurface surface="inset" class="p-3">
          <UiStack :gap="2">
            <p class="text-caption text-muted">
              {{ localize(copy.scenes.docsContentSurface.reference, props.locale) }}
            </p>
            <code class="break-all text-code text-secondary">--neoverse-color-text-primary</code>
          </UiStack>
        </UiSurface>
      </UiGrid>

      <UiDivider class="my-0" />

      <UiStack direction="row" :gap="2" class="flex-wrap items-center justify-between">
        <UiButton variant="ghost" size="sm">
          {{ localize(copy.scenes.docsContentSurface.previous, props.locale) }}
        </UiButton>
        <UiButton variant="secondary" size="sm">
          {{ localize(copy.scenes.docsContentSurface.next, props.locale) }}
          <template #trailing><LabIcon name="arrow-right" /></template>
        </UiButton>
      </UiStack>
    </UiStack>
  </UiSurface>
</template>
