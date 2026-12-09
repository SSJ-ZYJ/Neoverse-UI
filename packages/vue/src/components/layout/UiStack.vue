<script setup lang="ts">
import { stackLayoutStyle } from '@neoverse-ui/tokens';
import { computed } from 'vue';
import type { StackProps } from '../../types/layout';

const props = defineProps<StackProps>();
const layout = computed(() =>
  stackLayoutStyle({
    direction: props.direction,
    gap: props.gap,
    align: props.align,
    justify: props.justify,
    wrap: props.wrap,
  }),
);
</script>

<template>
  <component
    :is="props.as ?? 'div'"
    class="ui-layout-stack"
    :data-nv-layout-responsive="props.responsiveTo === 'container' ? 'container' : undefined"
    :style="layout"
  >
    <slot />
  </component>
</template>
