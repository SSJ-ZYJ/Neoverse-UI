<script setup lang="ts">
import { UiBadge } from '@neoverse-ui/vue';
import { localize, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import StateRow from '../../features/stage/StateRow.vue';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.badge;
const labelSizes = ['sm', 'md'] as const;
</script>

<template>
  <StateRow :label="copy.variants" :locale="props.locale">
    <UiBadge>{{ localize(copy.controls.neutral, props.locale) }}</UiBadge>
    <UiBadge variant="info">{{ localize(copy.controls.info, props.locale) }}</UiBadge>
    <UiBadge variant="success">{{ localize(copy.controls.success, props.locale) }}</UiBadge>
    <UiBadge variant="warning">{{ localize(copy.controls.warning, props.locale) }}</UiBadge>
    <UiBadge variant="danger">{{ localize(copy.controls.danger, props.locale) }}</UiBadge>
  </StateRow>
  <StateRow :label="copy.sizes" :locale="props.locale">
    <UiBadge size="sm">{{ localize(copy.controls.small, props.locale) }}</UiBadge>
    <UiBadge size="md">{{ localize(copy.controls.medium, props.locale) }}</UiBadge>
    <UiBadge size="lg">{{ localize(copy.controls.large, props.locale) }}</UiBadge>
  </StateRow>
  <StateRow
    v-for="size in labelSizes"
    :key="size"
    :label="size === 'sm' ? copy.smallLabels : copy.mediumLabels"
    :locale="props.locale"
  >
    <UiBadge
      v-for="label in ['Beta', '128', '已发布', 'Beta 版']"
      :key="label"
      :size="size"
      data-contract-badge-label
    >
      {{ label }}
    </UiBadge>
  </StateRow>
</template>
