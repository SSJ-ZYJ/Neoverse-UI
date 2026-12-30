<script setup lang="ts">
import { computed, useAttrs, useSlots } from 'vue';
import type { DockProps } from '../../types';
import UiControlSurface from '../surfaces/UiControlSurface.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<DockProps>(), {
  as: 'nav',
  layout: 'inline',
  surface: 'auto',
  hoverMode: 'static',
  edgeMode: 'auto',
  scale: 'lg',
  compact: false,
  shape: 'rounded',
  navigationIndicator: true,
});

const shape = computed(() =>
  props.radius === undefined ? props.shape : props.radius === 'pill' ? 'pill' : 'rounded',
);
const attrs = useAttrs();
const slots = useSlots();
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <UiControlSurface
    v-bind="forwardedAttrs"
    :as="props.as"
    :surface="props.surface"
    surface-role="panel"
    :hover-mode="props.hoverMode"
    :edge-mode="props.edgeMode"
    :scale="props.scale"
    :radius="props.radius"
    :data-shape="shape"
    :navigation-indicator="props.navigationIndicator"
    :navigation-width-key="
      props.layout === 'stacked' ? undefined : props.compact || (props.widthMotionKey ?? false)
    "
    navigation-selection
    :class="[
      'ui-dock',
      { 'ui-dock--compact': props.compact, 'ui-dock--stacked': props.layout === 'stacked' },
      attrs.class,
    ]"
    :style="attrs.style"
  >
    <slot />
    <template v-if="slots.trailing" #trailing>
      <slot name="trailing" />
    </template>
  </UiControlSurface>
</template>
