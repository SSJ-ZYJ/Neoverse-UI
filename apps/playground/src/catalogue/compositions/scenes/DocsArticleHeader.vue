<script setup lang="ts">
import { UiBadge, UiButton, UiDivider, UiIconButton, UiStack } from '@neoverse-ui/vue';
import { localize, moduleCopy } from '../../../content/playground-content';
import type { LabModuleProps } from '../../../features/catalogue/types';
import LabIcon from '../../../features/workspace/LabIcon.vue';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.composition;
</script>

<template>
  <UiStack as="header" :gap="4" class="min-w-0 p-4" data-composition-surface>
    <UiStack direction="row" :gap="3" class="flex-wrap items-start justify-between">
      <UiStack :gap="3" class="max-w-container-lg items-start">
        <UiBadge variant="info">
          {{ localize(copy.scenes.docsArticleHeader.eyebrow, props.locale) }}
        </UiBadge>
        <h4 class="text-heading font-heading leading-heading tracking-heading text-primary">
          {{ localize(copy.scenes.docsArticleHeader.title, props.locale) }}
        </h4>
        <p class="max-w-container-md text-body text-secondary">
          {{ localize(copy.scenes.docsArticleHeader.summary, props.locale) }}
        </p>
      </UiStack>

      <UiStack direction="row" :gap="2" class="items-center">
        <UiButton variant="ghost" size="sm">
          {{ localize(copy.scenes.docsArticleHeader.save, props.locale) }}
        </UiButton>
        <UiIconButton
          variant="ghost"
          size="sm"
          :label="localize(copy.scenes.docsArticleHeader.more, props.locale)"
        >
          <LabIcon name="menu" />
        </UiIconButton>
      </UiStack>
    </UiStack>

    <UiStack direction="row" :gap="3" class="flex-wrap items-center text-caption text-muted">
      <span>{{ localize(copy.scenes.docsArticleHeader.meta, props.locale) }}</span>
      <UiDivider orientation="vertical" decorative class="my-0" />
      <span>{{ localize(copy.scenes.docsArticleHeader.author, props.locale) }}</span>
    </UiStack>
  </UiStack>
</template>
