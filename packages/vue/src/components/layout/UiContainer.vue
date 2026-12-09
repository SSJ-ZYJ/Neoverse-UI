<script setup lang="ts">
import { containerLayoutStyle } from '@neoverse-ui/tokens';
import { computed } from 'vue';
import type { ContainerProps } from '../../types/layout';

const props = withDefaults(defineProps<ContainerProps>(), { padded: true });
const layout = computed(() => containerLayoutStyle({ width: props.width, padded: props.padded }));
</script>

<template>
  <component
    :is="props.as ?? 'div'"
    class="ui-layout-container"
    :class="{ 'ui-layout-query-scope': props.queryScope }"
    :style="layout"
  >
    <slot />
  </component>
</template>
