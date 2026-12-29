<script setup lang="ts">
import { bindProseScrollbars } from '@neoverse-ui/overlay-runtime';
import { computed, ref, watchPostEffect } from 'vue';
import type { ProseProps } from '../../types';

const props = withDefaults(defineProps<ProseProps>(), {
  as: 'div',
  measure: 'reading',
});
const root = ref<HTMLElement | null>(null);
watchPostEffect((onCleanup) => {
  if (root.value) onCleanup(bindProseScrollbars(root.value));
});
const classes = computed(() => [
  'neoverse-prose ui-prose',
  props.measure === 'none' ? '' : `ui-prose--${props.measure}`,
]);
</script>

<template>
  <component :is="props.as" ref="root" :class="classes">
    <slot />
  </component>
</template>
