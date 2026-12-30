<script setup lang="ts">
import { attachSelectionPlate } from '@neoverse-ui/motion';
import { bindElementScrollbars, focusElement } from '@neoverse-ui/overlay-runtime';
import { computed, ref, watchPostEffect } from 'vue';
import type { SidebarProps } from '../../types';

const props = withDefaults(defineProps<SidebarProps>(), {
  collapsed: undefined,
  defaultCollapsed: false,
  navigationIndicator: true,
  ariaLabel: 'Sidebar',
  expandLabel: 'Expand sidebar',
  collapseLabel: 'Collapse sidebar',
});
const emit = defineEmits<{ 'update:collapsed': [value: boolean] }>();

const internalCollapsed = ref(props.defaultCollapsed);
const resolvedCollapsed = computed(() => props.collapsed ?? internalCollapsed.value);
const sidebarRef = ref<HTMLElement | null>(null);
const navRef = ref<HTMLElement | null>(null);
const indicatorRef = ref<HTMLElement | null>(null);

watchPostEffect((onCleanup) => {
  if (navRef.value) onCleanup(bindElementScrollbars(navRef.value, 'vertical'));
});

watchPostEffect((onCleanup) => {
  const nav = navRef.value;
  const indicator = indicatorRef.value;
  const sidebar = sidebarRef.value;
  if (sidebar && nav) {
    onCleanup(
      attachSelectionPlate(nav, indicator, '.ui-navigation-item--active', {
        draggable: true,
        focusOnRelease: focusElement,
        groupSelector: '[data-neoverse-selection-group]',
        layoutOwner: sidebar,
        revealSelected: true,
      }),
    );
  }
});

function toggle() {
  const next = !resolvedCollapsed.value;
  if (props.collapsed === undefined) internalCollapsed.value = next;
  emit('update:collapsed', next);
}
</script>

<template>
  <aside
    ref="sidebarRef"
    class="ui-sidebar"
    :data-collapsed="resolvedCollapsed ? '' : undefined"
    :aria-label="props.ariaLabel"
  >
    <div class="ui-sidebar__header">
      <div class="ui-sidebar__brand">
        <slot name="header" />
      </div>
      <button
        class="ui-sidebar__toggle"
        type="button"
        :aria-expanded="!resolvedCollapsed"
        :aria-label="resolvedCollapsed ? props.expandLabel : props.collapseLabel"
        :title="resolvedCollapsed ? props.expandLabel : props.collapseLabel"
        @click="toggle"
      >
        <svg class="ui-sidebar__toggle-glyph" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m15 6-6 6 6 6" />
        </svg>
      </button>
    </div>

    <div ref="navRef" class="ui-sidebar__nav ui-navigation-selection-track">
      <span
        v-if="props.navigationIndicator"
        ref="indicatorRef"
        class="ui-navigation-selection"
        aria-hidden="true"
        data-ready="false"
      />
      <slot />
    </div>

    <div v-if="$slots.footer" class="ui-sidebar__footer">
      <slot name="footer" />
    </div>
  </aside>
</template>
