<script setup lang="ts">
import { computed, useSlots } from 'vue';
import type { DividerAlign, DividerProps, DividerVariant } from '../../types';

const props = withDefaults(defineProps<DividerProps>(), {
  orientation: 'horizontal',
  variant: 'solid',
  align: 'center',
  decorative: false,
});
const slots = useSlots();

const hasLabel = computed(() => Boolean(props.label) || Boolean(slots.default?.()));
const variantClasses: Record<Exclude<DividerVariant, 'solid'>, string> = {
  dashed: 'ui-divider--dashed',
  dotted: 'ui-divider--dotted',
  strong: 'ui-divider--strong',
  double: 'ui-divider--double',
  fade: 'ui-divider--fade',
  dots: 'ui-divider--dots',
};
const alignClasses: Record<DividerAlign, string> = {
  start: 'ui-divider--start',
  center: '',
  end: 'ui-divider--end',
};

const classes = computed(() => [
  'ui-divider',
  props.orientation === 'vertical' ? 'ui-divider--vertical' : '',
  props.variant === 'solid'
    ? ''
    : variantClasses[props.variant as Exclude<DividerVariant, 'solid'>],
  hasLabel.value ? 'ui-divider--label' : '',
  hasLabel.value ? (alignClasses[props.align as DividerAlign] ?? '') : '',
]);
</script>

<template>
  <div
    :class="classes"
    data-neoverse-size-motion
    :role="props.decorative ? undefined : 'separator'"
    :aria-orientation="props.decorative ? undefined : props.orientation"
    :aria-hidden="props.decorative ? 'true' : undefined"
  >
    <span v-if="hasLabel" data-neoverse-size-motion-label="flow">
      <span><slot>{{ props.label }}</slot></span>
    </span>
  </div>
</template>
