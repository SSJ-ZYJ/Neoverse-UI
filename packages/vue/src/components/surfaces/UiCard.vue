<script setup lang="ts">
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, useAttrs } from 'vue';
import type { CardProps } from '../../types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CardProps>(), {
  as: 'div',
  surface: 'auto',
});
const attrs = useAttrs();
const classes = computed(() => ['ui-card', getSurfaceClass(props.surface, 'panel')]);
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, 'data-neoverse-size-motion': _sizeMotion, ...rest } = attrs;
  return rest;
});
const sizeMotion = computed(() =>
  'data-neoverse-size-motion' in attrs ? attrs['data-neoverse-size-motion'] : '',
);
</script>

<template>
  <component
    :is="props.as"
    v-bind="forwardedAttrs"
    :class="[classes, attrs.class]"
    :style="attrs.style"
    :data-surface="props.surface"
    :data-ui-radius="props.radius"
    :data-neoverse-size-motion="sizeMotion"
  >
    <slot />
  </component>
</template>
