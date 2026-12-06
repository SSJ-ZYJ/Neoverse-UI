<script setup lang="ts">
import { gridItemLayoutStyle } from '@neoverse-ui/tokens';
import { computed } from 'vue';
import type { GridItemProps } from '../../types/layout';

const props = defineProps<GridItemProps>();
const layout = computed(() =>
  gridItemLayoutStyle({
    colSpan: props.colSpan,
    rowSpan: props.rowSpan,
    colStart: props.colStart,
    align: props.align,
    justify: props.justify,
  }),
);
</script>

<template>
  <component
    :is="props.as ?? 'div'"
    class="ui-layout-grid-item"
    :data-nv-layout-responsive="props.responsiveTo"
    :style="layout"
  >
    <slot />
  </component>
</template>
