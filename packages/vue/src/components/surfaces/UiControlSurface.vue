<script setup lang="ts">
import { attachControlSurfaceIndicator, createDockWidthMotion } from '@neoverse-ui/motion';
import { focusElement } from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass, type SurfaceRole } from '@neoverse-ui/tokens';
import { computed, onBeforeUnmount, ref, useAttrs, useSlots, watch, watchPostEffect } from 'vue';
import type { ControlSurfaceProps } from '../../types';

defineOptions({ inheritAttrs: false });

type ControlSurfaceCompositionProps = ControlSurfaceProps & {
  /** Material role of the enclosing adapter; standalone groups use the default. */
  surfaceRole?: SurfaceRole;
  /** Move the active item background with the shared indicator in Dock. */
  navigationSelection?: boolean;
  /** Boolean density keys cannot collide with a caller's string or number label key. */
  navigationWidthKey?: string | number | boolean | undefined;
};

const props = withDefaults(defineProps<ControlSurfaceCompositionProps>(), {
  as: 'div',
  surfaceRole: 'group',
  hoverMode: 'auto',
  edgeMode: 'auto',
  scale: 'md',
});

const attrs = useAttrs();
const slots = useSlots();
const primary = ref<HTMLElement>();
const indicator = ref<HTMLElement>();
const indicatorReady = ref(false);
if (props.navigationSelection) {
  const widths = createDockWidthMotion();
  const key = () => props.navigationWidthKey;
  watch(key, (next, previous) => {
    if (next === undefined || previous === undefined || !primary.value) widths.cancel();
    else widths.capture(primary.value);
  });
  watch(key, widths.animate, { flush: 'post' });
  onBeforeUnmount(widths.cancel);
}
watchPostEffect((onCleanup) => {
  indicatorReady.value = false;
  const group = primary.value;
  const marker = indicator.value;
  if (!props.navigationIndicator || !group || !marker) return;
  onCleanup(
    attachControlSurfaceIndicator(group, marker, {
      selection: props.navigationSelection ?? false,
      focusOnRelease: focusElement,
      onReady: (ready) => {
        indicatorReady.value = ready;
      },
    }),
  );
});
const surface = computed(() => props.surface ?? 'auto');
const classes = computed(() => [
  'ui-control-surface',
  getSurfaceClass(surface.value, props.surfaceRole),
  `ui-control-surface--scale-${props.scale}`,
]);
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <component
    :is="props.as"
    v-bind="forwardedAttrs"
    data-neoverse-size-motion
    :class="[
      classes,
      { 'ui-control-surface--shared-indicator': props.navigationIndicator },
      attrs.class,
    ]"
    :style="attrs.style"
    :data-surface="surface"
    :data-neoverse-navigation-indicator-ready="
      props.navigationIndicator && indicatorReady ? 'true' : undefined
    "
    :data-neoverse-surface-hover="props.hoverMode === 'static' ? 'static' : undefined"
    :data-neoverse-glass-edge-pass="props.edgeMode === 'local' ? 'css' : undefined"
  >
    <div ref="primary" class="ui-control-surface__group ui-control-surface__group--primary">
      <slot />
      <span
        v-if="props.navigationIndicator"
        ref="indicator"
        class="ui-control-surface__indicator"
        :class="{ 'ui-control-surface__indicator--selection': props.navigationSelection }"
        style="visibility: hidden;"
        :data-ready="indicatorReady"
        aria-hidden="true"
      >
        <template v-if="props.navigationSelection">
          <span class="ui-navigation-selection ui-dock__selection" />
          <span class="ui-dock__indicator-line" data-neoverse-content-reveal />
        </template>
      </span>
    </div>
    <template v-if="slots.trailing">
      <span class="ui-control-surface__divider" aria-hidden="true" />
      <div class="ui-control-surface__group ui-control-surface__group--trailing">
        <slot name="trailing" />
      </div>
    </template>
  </component>
</template>
