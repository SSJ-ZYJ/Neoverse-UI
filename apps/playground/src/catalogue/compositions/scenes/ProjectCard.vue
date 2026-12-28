<script setup lang="ts">
import {
  UiBadge,
  UiButton,
  UiCard,
  UiCollapse,
  UiGrid,
  UiIconButton,
  UiProgress,
  UiStack,
} from '@neoverse-ui/vue';
import { computed, ref, useId as vueId, watch } from 'vue';
import { localize, localized, moduleCopy } from '../../../content/playground-content';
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
  defineProps<
    LabModuleProps & { configuration?: Readonly<ProjectCardConfiguration>; archived?: boolean }
  >(),
  { configuration: () => projectCardPresets[0].props },
);
const copy = moduleCopy.composition.scenes.projectCard;
const previousSummary = localized('Color and typography foundations.', '配色与排版基础规范。');
const previousBrief = localized(
  'The previous release introduced the shared palette and type scale for both themes.',
  '上次发布为深浅两种主题提供了共用的色板和字号规范。',
);
const detailed = computed(() => props.configuration.content === 'detailed');
const percent = computed(
  () => new Intl.NumberFormat(props.locale, { style: 'percent', maximumFractionDigits: 2 }),
);
const saved = ref(false);
const expanded = ref(false);
const briefId = vueId();
const footer = ref<{ $el?: unknown } | null>(null);
const fallback = ref<{ $el?: unknown } | null>(null);
watch(detailed, (visible) => {
  if (visible) return;
  expanded.value = false;
  focusAfterRemoval(elementOf(footer.value), elementOf(fallback.value), document.activeElement);
});
</script>

<template>
  <UiCard :surface="props.configuration.surface" as="article" data-composition-surface>
    <UiGrid min-column-width="21rem" :gap="6">
      <UiStack :gap="4">
        <div class="flex items-start justify-between gap-3">
          <UiStack :gap="1">
            <p class="text-caption text-secondary">{{ localize(copy.category, props.locale) }}</p>
            <h3 class="text-2xl font-heading tracking-heading text-primary">
              {{ localize(copy.project, props.locale) }}
            </h3>
          </UiStack>
          <UiIconButton
            ref="fallback"
            variant="ghost"
            size="sm"
            :aria-pressed="saved"
            :label="localize(copy.bookmark, props.locale)"
            @click="saved = !saved"
          >
            <LabIcon :name="saved ? 'check' : 'bookmark'" />
          </UiIconButton>
        </div>
        <p v-if="detailed" class="text-body text-secondary" data-specimen-project-summary>
          {{ localize(props.archived ? previousSummary : copy.summary, props.locale) }}
        </p>
        <UiStack :gap="2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <UiBadge
              :variant="projectBadgeVariants[props.configuration.status]"
              data-specimen-status
            >
              {{ localize(projectStatusLabels[props.configuration.status], props.locale) }}
            </UiBadge>
            <span
              class="text-label font-label text-primary tabular-nums"
              data-specimen-progress-value
            >
              {{ percent.format(props.configuration.progress / 100) }}
            </span>
          </div>
          <UiProgress
            :value="props.configuration.progress"
            :max="100"
            :aria-label="localize(copy.progress, props.locale)"
          />
        </UiStack>
        <UiStack v-if="detailed" ref="footer" :gap="0" data-specimen-extra-actions>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="flex items-center gap-2 text-body-sm text-secondary">
              <LabIcon name="users" />{{ localize(copy.owner, props.locale) }}
            </span>
            <UiButton
              variant="ghost"
              size="sm"
              :aria-expanded="expanded"
              :aria-controls="briefId"
              @click="expanded = !expanded"
            >
              {{ localize(expanded ? copy.close : copy.open, props.locale) }}
              <template #trailing
                ><LabIcon name="chevron" :class="{ 'rotate-90': expanded }" /></template
              >
            </UiButton>
          </div>
          <UiCollapse :id="briefId" :open="expanded">
            <p class="pt-3 text-body-sm text-secondary">
              {{ localize(props.archived ? previousBrief : copy.brief, props.locale) }}
            </p>
          </UiCollapse>
        </UiStack>
      </UiStack>
      <slot />
    </UiGrid>
  </UiCard>
</template>
