<script setup lang="ts">
import { appShellLayoutStyle, normalizeAppShellPlacement } from '@neoverse-ui/tokens';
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
const sidebar = computed(() => normalizeAppShellPlacement(props.sidebarPlacement));
const aside = computed(() => normalizeAppShellPlacement(props.asidePlacement));
</script>

<template>
  <div
    class="ui-app-shell"
    :data-nv-layout-responsive="props.responsiveTo === 'container' ? 'container' : undefined"
    :data-nv-shell-sticky-header="props.stickyHeader ? '' : undefined"
    :style="style"
  >
    <div v-if="$slots.header" class="ui-app-shell__header"><slot name="header" /></div>
    <div class="ui-app-shell__body">
      <div
        v-if="$slots.sidebar"
        class="ui-app-shell__sidebar"
        :data-nv-shell-placement-lg="sidebar.lg === 'auto' ? undefined : sidebar.lg"
        :data-nv-shell-placement-xl="sidebar.xl === 'auto' ? undefined : sidebar.xl"
      >
        <slot name="sidebar" />
      </div>
      <div class="ui-app-shell__content"><slot /></div>
      <div
        v-if="$slots.aside"
        class="ui-app-shell__aside"
        :data-nv-shell-placement-lg="aside.lg === 'auto' ? undefined : aside.lg"
        :data-nv-shell-placement-xl="aside.xl === 'auto' ? undefined : aside.xl"
      >
        <slot name="aside" />
      </div>
    </div>
    <div v-if="$slots.footer" class="ui-app-shell__footer"><slot name="footer" /></div>
  </div>
</template>
