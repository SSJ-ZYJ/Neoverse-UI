<script setup lang="ts">
import { UiAction, UiButton, UiDivider, UiStack, UiSurface } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { localize, moduleCopy } from '../../../content/playground-content';
import type { LabModuleProps } from '../../../features/catalogue/types';
import LabIcon from '../../../features/workspace/LabIcon.vue';
import { chapters } from '../chapters';

const props = defineProps<LabModuleProps & { embedded?: boolean }>();
const active = defineModel<number>({ default: 0 });
const chapter = computed(() => chapters[active.value] ?? chapters[0]);
const copy = moduleCopy.composition.scenes.docsContentSurface;
</script>

<template>
  <UiSurface
    as="article"
    :surface="props.embedded ? 'none' : 'auto'"
    :class="props.embedded ? 'p-2' : 'rounded-card p-5'"
    :data-composition-surface="props.embedded ? undefined : ''"
  >
    <UiStack :gap="4">
      <UiStack :gap="2" aria-live="polite">
        <div class="flex items-center justify-between gap-2 text-body-sm text-secondary">
          <span>{{ localize(chapter.label, props.locale) }}</span>
          <span class="tabular-nums">{{ active + 1 }} / {{ chapters.length }}</span>
        </div>
        <h3 class="text-title-lg font-title text-primary">
          {{ localize(chapter.title, props.locale) }}
        </h3>
        <p class="text-body text-secondary">{{ localize(chapter.body, props.locale) }}</p>
      </UiStack>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <code class="min-w-0 text-code text-secondary wrap-anywhere">{{ chapter.reference }}</code>
        <UiAction :href="chapter.href" variant="ghost" size="sm">
          {{ localize(copy.reference, props.locale) }}
          <template #trailing><LabIcon name="arrow-right" /></template>
        </UiAction>
      </div>
      <UiDivider class="my-0" />
      <div class="flex flex-wrap items-center justify-between gap-2">
        <UiButton variant="ghost" size="sm" :disabled="active === 0" @click="active--">
          {{ localize(copy.previous, props.locale) }}
        </UiButton>
        <UiButton
          variant="secondary"
          size="sm"
          :disabled="active === chapters.length - 1"
          @click="active++"
        >
          {{ localize(copy.next, props.locale) }}
        </UiButton>
      </div>
    </UiStack>
  </UiSurface>
</template>
