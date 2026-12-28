<script setup lang="ts">
import {
  useAnchoredTooltip as bindAnchoredTooltip,
  type TooltipSurfaceVariant,
  UiButton,
  UiTooltipSurface,
} from '@neoverse-ui/vue';
import { type Locale, localize, localized } from '../../content/playground-content';

const props = withDefaults(defineProps<{ locale: Locale; variant?: TooltipSurfaceVariant }>(), {
  variant: 'neutral',
});
const { activeTrigger, triggerProps, tooltipProps } = bindAnchoredTooltip();
const actions = [
  {
    id: 'export',
    label: localized('Export', '导出'),
    hint: localized('Select a file to export.', '请先选择要导出的文件。'),
  },
  {
    id: 'publish',
    label: localized('Publish', '发布'),
    hint: localized('Request approval before publishing.', '请先申请发布审批。'),
  },
] as const;
</script>

<template>
  <div class="flex gap-2" data-contract-tooltip>
    <UiButton
      v-for="action in actions"
      :key="action.id"
      v-bind="triggerProps"
      :data-contract-tooltip-trigger="action.id"
      :data-hint="localize(action.hint, props.locale)"
      variant="secondary"
      aria-disabled="true"
    >
      {{ localize(action.label, props.locale) }}
    </UiButton>
  </div>
  <UiTooltipSurface v-bind="tooltipProps" :variant="props.variant">
    {{ activeTrigger?.dataset.hint }}
  </UiTooltipSurface>
</template>
