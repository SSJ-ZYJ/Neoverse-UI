<script setup lang="ts">
import { computed } from 'vue';
import type { ProgressProps, ProgressTone } from '../../types';

const props = withDefaults(defineProps<ProgressProps>(), {
  value: 0,
  max: 100,
  variant: 'linear',
  tone: 'accent',
  size: 'md',
  indeterminate: false,
  showValue: false,
  disabled: false,
});
const radius = 20;
const circumference = 2 * Math.PI * radius;

const maximum = computed(() => (Number.isFinite(props.max) && props.max > 0 ? props.max : 100));
const current = computed(() => {
  const raw = Number.isFinite(props.value) ? props.value : 0;
  return Math.min(maximum.value, Math.max(0, raw));
});
const percentage = computed(() => (current.value / maximum.value) * 100);
const roundedPercentage = computed(() => Math.round(percentage.value));
const toneClasses: Record<ProgressTone, string> = {
  accent: '',
  success: 'ui-progress--success',
  warning: 'ui-progress--warning',
  danger: 'ui-progress--danger',
};
const classes = computed(() => [
  'ui-progress',
  `ui-progress--${props.variant}`,
  `ui-progress--${props.size}`,
  toneClasses[props.tone as ProgressTone] ?? '',
  props.indeterminate ? 'ui-progress--indeterminate' : '',
]);
const accessibleLabel = computed(() => props.ariaLabel ?? props.label ?? 'Progress');
const dashOffset = computed(() => circumference * (1 - percentage.value / 100));
const valueText = computed(() => `${roundedPercentage.value}%`);
</script>

<template>
  <div
    :class="classes"
    data-neoverse-size-motion
    :data-disabled="props.disabled ? '' : undefined"
    role="progressbar"
    :aria-label="accessibleLabel"
    aria-valuemin="0"
    :aria-valuemax="maximum"
    :aria-valuenow="props.indeterminate ? undefined : current"
    :aria-valuetext="props.indeterminate ? undefined : valueText"
  >
    <template v-if="props.variant === 'linear'">
      <div v-if="props.label || props.showValue" class="ui-progress__header">
        <span v-if="props.label" class="ui-progress__label">{{ props.label }}</span>
        <span v-if="props.showValue && !props.indeterminate" class="ui-progress__readout">
          {{ valueText }}
        </span>
      </div>
      <div class="ui-progress__track">
        <div
          class="ui-progress__fill"
          :style="props.indeterminate ? undefined : { inlineSize: `${percentage}%` }"
        ></div>
      </div>
    </template>

    <template v-else>
      <svg class="ui-progress__circular" viewBox="0 0 48 48" aria-hidden="true">
        <circle class="ui-progress__circular-track" cx="24" cy="24" :r="radius" />
        <circle
          class="ui-progress__circular-fill"
          cx="24"
          cy="24"
          :r="radius"
          :stroke-dasharray="circumference"
          :stroke-dashoffset="props.indeterminate ? undefined : dashOffset"
        />
      </svg>
      <span v-if="props.showValue && !props.indeterminate" class="ui-progress__value">
        {{ valueText }}
      </span>
    </template>
  </div>
</template>
