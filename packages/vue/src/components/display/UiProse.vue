<script setup lang="ts">
import { computed } from 'vue';
import type { ProseProps } from '../../types';

const props = withDefaults(defineProps<ProseProps>(), {
  as: 'div',
  measure: 'reading',
});
const classes = computed(() => [
  'neoverse-prose ui-prose',
  props.measure === 'none' ? '' : `ui-prose--${props.measure}`,
]);
</script>

<template>
  <component :is="props.as" :class="classes">
    <slot />
  </component>
</template>
