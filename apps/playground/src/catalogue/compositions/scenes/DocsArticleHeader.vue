<script setup lang="ts">
import { UiAction, UiButton, UiStack } from '@neoverse-ui/vue';
import { ref } from 'vue';
import { localize, moduleCopy } from '../../../content/playground-content';
import type { LabModuleProps } from '../../../features/catalogue/types';
import LabIcon from '../../../features/workspace/LabIcon.vue';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.composition.scenes.docsArticleHeader;
const saved = ref(false);
</script>

<template>
  <UiStack as="header" :gap="4" class="max-w-reading" data-composition-surface>
    <div class="flex flex-wrap items-center gap-3 text-body-sm text-secondary">
      <span class="text-accent-primary">{{ localize(copy.eyebrow, props.locale) }}</span>
      <span>{{ localize(copy.meta, props.locale) }}</span>
    </div>
    <h3 class="text-3xl font-heading tracking-heading text-primary">
      {{ localize(copy.title, props.locale) }}
    </h3>
    <p class="text-body text-secondary">{{ localize(copy.summary, props.locale) }}</p>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <span class="text-body-sm text-secondary">{{ localize(copy.author, props.locale) }}</span>
      <div class="flex flex-wrap items-center gap-4 px-2">
        <UiButton variant="ghost" size="sm" :aria-pressed="saved" @click="saved = !saved">
          <template #leading><LabIcon :name="saved ? 'check' : 'bookmark'" /></template>
          {{ localize(saved ? copy.saved : copy.save, props.locale) }}
        </UiButton>
        <UiAction href="#composition-reading" size="sm">
          {{ localize(copy.read, props.locale) }}
          <template #trailing><LabIcon name="arrow-right" /></template>
        </UiAction>
      </div>
    </div>
  </UiStack>
</template>
