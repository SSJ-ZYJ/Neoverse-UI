<script setup lang="ts">
import { bindElementScrollbars } from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import { computed, ref, useAttrs, watchPostEffect } from 'vue';
import type { TableProps } from '../../types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TableProps>(), {
  glassNesting: 'local',
  striped: true,
  hoverable: true,
});
const attrs = useAttrs();
const region = ref<HTMLElement | null>(null);
watchPostEffect((onCleanup) => {
  if (region.value) onCleanup(bindElementScrollbars(region.value, 'horizontal'));
});
const classes = computed(() => [
  'ui-table',
  getSurfaceClass('auto', 'table'),
  props.stacked && 'ui-table--stacked',
  props.striped && 'ui-table--striped',
  props.hoverable && 'ui-table--hoverable',
]);
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div
    ref="region"
    class="ui-table-region"
    :data-ui-radius="props.radius"
    data-ui-table-region
    data-neoverse-size-motion
  >
    <table
      v-bind="forwardedAttrs"
      :class="[classes, attrs.class]"
      :style="attrs.style"
      :data-neoverse-glass-nesting="props.glassNesting"
      data-neoverse-size-motion-label="content"
    >
      <caption v-if="props.caption || $slots.caption" class="ui-table__caption">
        <slot name="caption">{{ props.caption }}</slot>
      </caption>
      <slot />
    </table>
  </div>
</template>
