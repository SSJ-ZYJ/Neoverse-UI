<script setup lang="ts">
import { computed } from 'vue';
import type { SpinnerProps } from '../../types';

const props = withDefaults(defineProps<SpinnerProps>(), {
  variant: 'ring',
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
  <span
    :class="classes"
    :style="{
      color: props.color,
      '--neoverse-spinner-duration':
        props.duration && props.duration > 0 ? `${props.duration}ms` : undefined,
    }"
    data-neoverse-size-motion
    role="status"
    aria-live="polite"
  >
    <svg class="ui-spinner__glyph" viewBox="0 0 24 24" aria-hidden="true">
      <g v-if="props.variant === 'dots'" class="ui-spinner__dots">
        <circle cx="4" cy="12" r="3" />
        <circle cx="12" cy="12" r="3" />
        <circle cx="20" cy="12" r="3" />
      </g>
      <g v-else-if="props.variant === 'bars'" class="ui-spinner__bars">
        <rect x="3" y="3" width="4" height="18" rx="2" />
        <rect x="10" y="3" width="4" height="18" rx="2" />
        <rect x="17" y="3" width="4" height="18" rx="2" />
      </g>
      <template v-else-if="props.variant === 'ripple'">
        <circle cx="12" cy="12" r="3" />
        <circle class="ui-spinner__ripple" cx="12" cy="12" r="10" fill="none" />
      </template>
      <g v-else-if="props.variant === 'orbit'" class="ui-spinner__orbit" fill="none">
        <path d="M9.25 3a9.41 9.41 0 0 0 0 18" />
        <path d="M14.75 3a9.41 9.41 0 0 1 0 18" />
      </g>
      <template v-else>
        <circle class="ui-spinner__track" cx="12" cy="12" r="9" fill="none" />
        <circle class="ui-spinner__arc" cx="12" cy="12" r="9" />
      </template>
    </svg>
    <span
      v-if="props.label"
      class="ui-spinner__label"
      :style="{ color: props.labelColor }"
      data-neoverse-size-motion-label
      >{{
        props.label
      }}</span
    >
    <span v-else class="ui-spinner__label--hidden">{{ accessibleLabel }}</span>
  </span>
</template>
