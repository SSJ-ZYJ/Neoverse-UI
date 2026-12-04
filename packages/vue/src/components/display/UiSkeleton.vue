<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import type { SkeletonEffect, SkeletonProps, SkeletonVariant } from '../../types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SkeletonProps>(), {
  variant: 'text',
  effect: 'shimmer',
});

const attrs = useAttrs();

const variantClasses: Record<SkeletonVariant, string> = {
  text: 'ui-skeleton--text',
  title: 'ui-skeleton--title',
  avatar: 'ui-skeleton--avatar',
  circle: 'ui-skeleton--circle',
  rect: 'ui-skeleton--rect',
};

const effectClasses: Record<SkeletonEffect, string> = {
  shimmer: 'ui-skeleton--shimmer',
  pulse: 'ui-skeleton--pulse',
  none: 'ui-skeleton--static',
};

const classes = computed(() => [
  'ui-skeleton skeleton-surface',
  variantClasses[props.variant as SkeletonVariant] ?? variantClasses.text,
  effectClasses[props.effect as SkeletonEffect] ?? effectClasses.shimmer,
]);

const lineCount = computed(() => {
  if (typeof props.lines !== 'number' || !Number.isFinite(props.lines)) return 0;
  return Math.max(0, Math.floor(props.lines));
});

const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

const formatSize = (value: string | number): string =>
  typeof value === 'number' ? `${value}px` : value;

const skeletonStyle = computed<Record<string, string | number>>(() => {
  const style: Record<string, string | number> = {};
  if (props.width !== undefined) {
    style.width = formatSize(props.width);
  }
  if (props.height !== undefined) {
    style.height = formatSize(props.height);
  }
  if (props.radius !== undefined && props.variant === 'rect') {
    style['--ui-skeleton-radius'] = props.radius;
  }
  return style;
});

const singleLineStyle = computed<Record<string, string | number>>(() =>
  props.width === undefined ? {} : { width: formatSize(props.width) },
);

const multiLineStyle = computed<Record<string, string | number>>(() =>
  props.width === undefined ? {} : { width: formatSize(props.width) },
);
</script>

<template>
  <span
    v-if="lineCount === 1"
    v-bind="forwardedAttrs"
    :aria-hidden="true"
    :class="['ui-skeleton-line', attrs.class]"
    :style="attrs.style"
  >
    <span :data-effect="props.effect" :class="classes" :style="singleLineStyle" />
  </span>
  <span
    v-else-if="lineCount > 1"
    v-bind="forwardedAttrs"
    :aria-hidden="true"
    :class="['ui-skeleton-lines', attrs.class]"
    :style="[attrs.style, multiLineStyle]"
  >
    <span v-for="index in lineCount" :key="index" class="ui-skeleton-line">
      <span :data-effect="props.effect" :class="classes" />
    </span>
  </span>
  <span
    v-else
    v-bind="forwardedAttrs"
    :aria-hidden="true"
    :data-effect="props.effect"
    :class="[classes, attrs.class]"
    :style="[attrs.style, skeletonStyle]"
  />
</template>
