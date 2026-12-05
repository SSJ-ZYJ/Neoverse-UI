<script setup lang="ts">
import { gridLayoutStyle } from '@neoverse-ui/tokens';
import { computed } from 'vue';
import type { GridProps } from '../../types/layout';

const props = defineProps<GridProps>();
const layout = computed(() =>
  gridLayoutStyle({ columns: props.columns, minColumnWidth: props.minColumnWidth, gap: props.gap }),
);
</script>

<template>
  <component
    :is="props.as ?? 'div'"
    class="ui-layout-grid"
    :data-nv-layout-responsive="props.responsiveTo === 'container' ? 'container' : undefined"
    :style="layout"
  >
    <slot />
  </component>
</template>
