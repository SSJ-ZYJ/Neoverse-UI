<script setup lang="ts">
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, useAttrs } from 'vue';
import type { TooltipSurfaceProps } from '../../types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TooltipSurfaceProps>(), {
  as: 'div',
  variant: 'neutral',
});
const attrs = useAttrs();
const classes = computed(() => [
  'ui-tooltip-surface',
  getSurfaceClass('auto', 'compactOverlay'),
  `ui-tooltip-surface--${props.variant}`,
]);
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
    data-surface="auto"
    data-neoverse-surface-hover="static"
    data-neoverse-surface-overflow="visible"
    data-neoverse-tooltip-surface
    :data-neoverse-size-motion="sizeMotion"
  >
    <span class="ui-tooltip-surface__content" data-neoverse-size-motion-label="flow">
      <span><slot /></span>
    </span>
  </component>
</template>
