<script setup lang="ts">
import { computed } from 'vue';
import type { StatusIndicatorProps, StatusIndicatorSize, StatusIndicatorStatus } from '../../types';

const props = withDefaults(defineProps<StatusIndicatorProps>(), {
  status: 'neutral',
  size: 'sm',
  pulse: false,
  loading: false,
});

const classes = computed(() => [
  'ui-status-indicator',
  `ui-status-indicator--${props.status as StatusIndicatorStatus}`,
  `ui-status-indicator--${props.size as StatusIndicatorSize}`,
  {
    'ui-status-indicator--pulse': props.pulse && !props.loading,
    'ui-status-indicator--loading': props.loading,
  },
]);
</script>

<template>
  <span :class="classes" data-neoverse-size-motion>
    <i class="ui-status-indicator__dot" aria-hidden="true" />
    <span class="ui-status-indicator__label" data-neoverse-size-motion-label><slot /></span>
  </span>
</template>
