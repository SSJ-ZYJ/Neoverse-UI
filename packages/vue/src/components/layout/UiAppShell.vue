<script setup lang="ts">
import { appShellLayoutStyle } from '@neoverse-ui/tokens';
import { computed } from 'vue';
import type { AppShellProps } from '../../types/layout';

const props = defineProps<AppShellProps>();
defineSlots<{
  header?: () => unknown;
  sidebar?: () => unknown;
  default: () => unknown;
  aside?: () => unknown;
  footer?: () => unknown;
}>();
const style = computed(() => appShellLayoutStyle(props.gap));
</script>

<template>
  <div class="ui-app-shell" :style="style">
    <div v-if="$slots.header" class="ui-app-shell__header"><slot name="header" /></div>
    <div class="ui-app-shell__body">
      <div v-if="$slots.sidebar" class="ui-app-shell__sidebar"><slot name="sidebar" /></div>
      <div class="ui-app-shell__content"><slot /></div>
      <div v-if="$slots.aside" class="ui-app-shell__aside"><slot name="aside" /></div>
    </div>
    <div v-if="$slots.footer" class="ui-app-shell__footer"><slot name="footer" /></div>
  </div>
</template>
