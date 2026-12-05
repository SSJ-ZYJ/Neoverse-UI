<script setup lang="ts">
import { UiBadge, UiButton, UiCard, UiIconButton, UiProgress, UiStack } from '@neoverse-ui/vue';
import { computed, ref, watch } from 'vue';
import { localize, moduleCopy } from '../../../content/playground-content';
import type { LabModuleProps } from '../../../features/catalogue/types';
import LabIcon from '../../../features/workspace/LabIcon.vue';
import {
  type ProjectCardConfiguration,
  projectBadgeVariants,
  projectCardPresets,
  projectStatusLabels,
} from '../composition-settings';
import { elementOf, focusAfterRemoval } from '../scene-focus';

const props = withDefaults(
  defineProps<LabModuleProps & { configuration?: Readonly<ProjectCardConfiguration> }>(),
  { configuration: () => projectCardPresets[0].props },
);
const copy = moduleCopy.composition.scenes.projectCard;
const detailed = computed(() => props.configuration.content === 'detailed');
const percent = computed(
  () => new Intl.NumberFormat(props.locale, { style: 'percent', maximumFractionDigits: 2 }),
);
const footer = ref<{ $el?: unknown } | null>(null);
const fallback = ref<{ $el?: unknown } | null>(null);
// Hiding can unmount the control that owns focus when an activation does not
// move focus itself, such as a platform-level click or assistant action.
watch(
  () => props.configuration.content,
  (content) => {
    if (content === 'detailed') return;
    focusAfterRemoval(elementOf(footer.value), elementOf(fallback.value), document.activeElement);
  },
  { flush: 'pre' },
);
</script>

<template>
  <UiCard :surface="props.configuration.surface" data-composition-surface>
    <UiStack :gap="3">
      <UiStack direction="row" :gap="3" class="flex-wrap items-start justify-between">
        <UiStack :gap="1">
          <p class="text-caption text-accent-primary">
            {{ localize(copy.category, props.locale) }}
          </p>
          <h4 class="text-subtitle font-heading tracking-heading text-primary">
            {{ localize(copy.project, props.locale) }}
          </h4>
        </UiStack>
        <UiStack direction="row" :gap="2" class="items-center">
          <UiBadge :variant="projectBadgeVariants[props.configuration.status]" data-specimen-status>
            {{ localize(projectStatusLabels[props.configuration.status], props.locale) }}
          </UiBadge>
          <UiIconButton
            ref="fallback"
            variant="ghost"
            size="sm"
            :label="localize(copy.more, props.locale)"
          >
            <LabIcon name="menu" />
          </UiIconButton>
        </UiStack>
      </UiStack>

      <p v-if="detailed" class="text-body text-secondary" data-specimen-project-summary>
        {{ localize(copy.summary, props.locale) }}
      </p>

      <UiStack :gap="2">
        <UiStack direction="row" :gap="2" class="items-center justify-between">
          <span class="text-label font-label text-primary">
            {{ localize(copy.progress, props.locale) }}
          </span>
          <span class="text-caption text-secondary" data-specimen-progress-value>
            {{ percent.format(props.configuration.progress / 100) }}
          </span>
        </UiStack>
        <UiProgress
          :value="props.configuration.progress"
          :max="100"
          :aria-label="localize(copy.progress, props.locale)"
        />
      </UiStack>

      <UiStack
        v-if="detailed"
        ref="footer"
        direction="row"
        :gap="2"
        class="flex-wrap items-center justify-between"
        data-specimen-extra-actions
      >
        <span class="text-caption text-muted">
          {{ localize(copy.updated, props.locale) }}
        </span>
        <UiButton variant="ghost" size="sm">
          {{ localize(copy.open, props.locale) }}
          <template #trailing><LabIcon name="arrow-right" /></template>
        </UiButton>
      </UiStack>
    </UiStack>
  </UiCard>
</template>
