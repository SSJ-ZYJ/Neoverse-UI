<script setup lang="ts">
import { attachSelectionPlate } from '@neoverse-ui/motion';
import { computed, onBeforeUnmount, onMounted, ref, watch, watchPostEffect } from 'vue';
import type { TableOfContentsProps } from '../../types';
import UiNavigationItem from './UiNavigationItem.vue';

const props = withDefaults(defineProps<TableOfContentsProps>(), {
  activeId: undefined,
  appearance: 'rail',
  offset: 96,
  maxLevel: 6,
});
const emit = defineEmits<{
  'update:activeId': [value: string];
  change: [value: string];
}>();

const visibleItems = computed(() =>
  props.items.filter((item) => (item.level ?? 1) <= props.maxLevel),
);
const internalActive = ref(props.activeId ?? visibleItems.value[0]?.id ?? '');
const activeId = computed(() => props.activeId ?? internalActive.value);
const navRef = ref<HTMLElement | null>(null);
const indicatorRef = ref<HTMLElement | null>(null);
let frame = 0;

watchPostEffect((onCleanup) => {
  const nav = navRef.value;
  const indicator = indicatorRef.value;
  if (nav && indicator) {
    onCleanup(attachSelectionPlate(nav, indicator, '.ui-navigation-item--active'));
  }
});

function measure() {
  if (typeof document === 'undefined') return;
  let current = visibleItems.value[0]?.id ?? '';
  for (const item of visibleItems.value) {
    const element = document.getElementById(item.id);
    if (element === null) continue;
    if (element.getBoundingClientRect().top <= props.offset) current = item.id;
  }
  if (current === '' || current === activeId.value) return;
  internalActive.value = current;
  emit('update:activeId', current);
  emit('change', current);
}

function schedule() {
  if (typeof window === 'undefined' || frame !== 0) return;
  frame = window.requestAnimationFrame(() => {
    frame = 0;
    measure();
  });
}

function select(id: string) {
  // Scroll tracking owns existing targets so smooth jumps do not briefly select ahead.
  if (document.getElementById(id)) return;
  internalActive.value = id;
  emit('update:activeId', id);
  emit('change', id);
}

onMounted(() => {
  window.addEventListener('scroll', schedule, { passive: true, capture: true });
  window.addEventListener('resize', schedule, { passive: true });
  schedule();
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', schedule, { capture: true });
  window.removeEventListener('resize', schedule);
  if (frame !== 0) window.cancelAnimationFrame(frame);
});

watch(
  visibleItems,
  () => {
    internalActive.value = props.activeId ?? visibleItems.value[0]?.id ?? '';
    schedule();
  },
  { deep: true },
);

watch(() => props.offset, schedule);

watch(
  () => props.activeId,
  (value) => {
    if (value !== undefined) internalActive.value = value;
  },
);
</script>

<template>
  <nav
    ref="navRef"
    class="ui-toc ui-navigation-selection-track"
    :class="`ui-toc--${props.appearance}`"
    :aria-label="props.ariaLabel"
    data-neoverse-size-motion
  >
    <span
      ref="indicatorRef"
      class="ui-navigation-selection"
      aria-hidden="true"
      data-ready="false"
    />
    <ol class="ui-toc__list">
      <li v-for="(item, index) in visibleItems" :key="item.id">
        <UiNavigationItem
          class="ui-toc__link"
          :class="{ 'ui-toc__link--root': (item.level ?? 1) <= 1 }"
          :href="`#${item.id}`"
          :label="item.label"
          :active="item.id === activeId"
          indicator-placement="start"
          :aria-current="item.id === activeId ? 'location' : undefined"
          :style="{ '--ui-toc-level': Math.max(0, (item.level ?? 1) - 1) }"
          @click="select(item.id)"
        >
          <template v-if="props.appearance !== 'rail'" #icon>
            <span v-if="props.appearance === 'bulleted'" class="ui-toc__bullet" />
            <span v-else class="ui-toc__number">{{ index + 1 }}</span>
          </template>
        </UiNavigationItem>
      </li>
    </ol>
  </nav>
</template>
