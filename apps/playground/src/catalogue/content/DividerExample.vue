<script setup lang="ts">
import { localize, localized } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';

const props = defineProps<LabModuleProps>();

const variants = [
  {
    id: 'solid',
    label: localized('Solid (default)', '实线（默认）'),
    usage: '<hr> / .ui-divider',
    attr: undefined,
  },
  {
    id: 'dashed',
    label: localized('Dashed', '虚线'),
    usage: 'hr[data-divider="dashed"] / .ui-divider--dashed',
    attr: 'dashed',
  },
  {
    id: 'dotted',
    label: localized('Dotted', '点线'),
    usage: 'hr[data-divider="dotted"] / .ui-divider--dotted',
    attr: 'dotted',
  },
  {
    id: 'strong',
    label: localized('Strong', '加粗'),
    usage: 'hr[data-divider="strong"] / .ui-divider--strong',
    attr: 'strong',
  },
  {
    id: 'double',
    label: localized('Double', '双线'),
    usage: 'hr[data-divider="double"] / .ui-divider--double',
    attr: 'double',
  },
  {
    id: 'fade',
    label: localized('Fade', '渐变淡出'),
    usage: 'hr[data-divider="fade"] / .ui-divider--fade',
    attr: 'fade',
  },
  {
    id: 'dots',
    label: localized('Ornamental dots', '三点饰线'),
    usage: 'hr[data-divider="dots"] / .ui-divider--dots',
    attr: 'dots',
  },
] as const;

const labeledCopy = {
  label: localized('Labeled divider', '带文字标签分隔线'),
  usage: '.ui-divider.ui-divider--label',
  text: localized('Section break', '章节分隔'),
} as const;
</script>

<template>
  <div class="neoverse-prose grid min-w-0 gap-5" data-content-divider>
    <div v-for="variant in variants" :key="variant.id" class="divider-row">
      <div class="divider-row__meta">
        <span class="text-label font-label text-primary">
          {{ localize(variant.label, props.locale) }}
        </span>
        <code class="text-caption text-muted">{{ variant.usage }}</code>
      </div>
      <hr :data-divider="variant.attr" class="divider-row__rule">
    </div>

    <div class="divider-row">
      <div class="divider-row__meta">
        <span class="text-label font-label text-primary">
          {{ localize(labeledCopy.label, props.locale) }}
        </span>
        <code class="text-caption text-muted">{{ labeledCopy.usage }}</code>
      </div>
      <div class="ui-divider ui-divider--label divider-row__rule">
        {{ localize(labeledCopy.text, props.locale) }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.divider-row {
  display: grid;
  gap: var(--neoverse-space-2);
  padding-block: var(--neoverse-space-2);
}

.divider-row__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--neoverse-space-2);
}

.divider-row__rule {
  margin-block: var(--neoverse-space-3);
}
</style>
