<script setup lang="ts">
import type { DetailListProps } from '../../types/profile';

const props = withDefaults(defineProps<DetailListProps>(), {
  variant: 'rows',
  align: 'baseline',
  inset: false,
});
</script>

<template>
  <dl
    class="ui-detail-list"
    :data-variant="props.variant"
    :data-align="props.align"
    :data-inset="props.inset ? '' : undefined"
    data-neoverse-size-motion
  >
    <slot />
  </dl>
</template>
