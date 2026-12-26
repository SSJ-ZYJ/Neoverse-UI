<script setup lang="ts">
import { frameLocale, frameView } from '../../app/frame-state';
import MaterialLegend from './MaterialLegend.vue';

interface MaterialBackdropProps {
  edge?: 'framed' | 'inset';
}

const props = withDefaults(defineProps<MaterialBackdropProps>(), {
  edge: 'framed',
});
</script>

<template>
  <div
    class="playground-material-backdrop min-w-0 overflow-visible"
    :class="{
      'ui-surface-rim': frameView && props.edge === 'inset',
      'playground-material-backdrop--framed': props.edge === 'framed',
    }"
  >
    <slot />
    <MaterialLegend :locale="frameLocale" />
  </div>
</template>
