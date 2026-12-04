<script setup lang="ts">
import { computed } from 'vue';
import type { SpinnerProps } from '../../types';

const props = withDefaults(defineProps<SpinnerProps>(), {
  size: 'md',
  block: false,
});
const accessibleLabel = computed(() => props.ariaLabel ?? props.label ?? 'Loading');
const classes = computed(() => [
  'ui-spinner',
  `ui-spinner--${props.size}`,
  props.block ? 'ui-spinner--block' : '',
]);
</script>

<template>
  <span :class="classes" data-neoverse-size-motion role="status" aria-live="polite">
    <svg class="ui-spinner__glyph" viewBox="0 0 24 24" aria-hidden="true">
      <circle class="ui-spinner__track" cx="12" cy="12" r="9" fill="none" />
      <circle class="ui-spinner__arc" cx="12" cy="12" r="9" />
    </svg>
    <span v-if="props.label" class="ui-spinner__label" data-neoverse-size-motion-label>{{
      props.label
    }}</span>
    <span v-else class="ui-spinner__label--hidden">{{ accessibleLabel }}</span>
  </span>
</template>
