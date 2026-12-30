<script setup lang="ts">
import { attachLayoutReflow, attachSelectionIndicator } from '@neoverse-ui/motion';
import { computed, ref, watchPostEffect } from 'vue';
import type { PaginationProps } from '../../types';

const props = withDefaults(defineProps<PaginationProps>(), { pageLabel: 'Page' });
const emit = defineEmits<{ 'update:page': [value: number] }>();
const navigation = ref<HTMLElement | null>(null);
const track = ref<HTMLElement | null>(null);
const indicator = ref<HTMLElement | null>(null);
watchPostEffect((onCleanup) => {
  if (!navigation.value || !track.value || !indicator.value) return;
  const disposeIndicator = attachSelectionIndicator(
    track.value,
    indicator.value,
    '[aria-current="page"]',
  );
  const disposeLayout = attachLayoutReflow(
    navigation.value,
    track.value,
    'button, .ui-pagination__ellipsis',
  );
  onCleanup(() => {
    disposeLayout();
    disposeIndicator();
  });
});
const count = computed(() => {
  if (props.totalPages === undefined) return undefined;
  return Number.isFinite(props.totalPages) ? Math.max(0, Math.floor(props.totalPages)) : 0;
});
const current = computed(() => {
  const page = Math.max(1, Math.floor(props.page));
  return count.value === undefined ? page : Math.min(page, count.value);
});
const canGoBack = computed(
  () => current.value > 1 && (count.value !== undefined || props.hasPrevious),
);
const canGoForward = computed(() =>
  count.value === undefined ? props.hasNext : current.value < count.value,
);
const pages = computed((): Array<number | 'leading-gap' | 'trailing-gap'> => {
  if (!count.value) return [];
  const picked = new Set([1, count.value]);
  const start =
    current.value <= 5 ? 1 : current.value >= count.value - 4 ? count.value - 4 : current.value - 2;
  const end =
    current.value <= 5 ? 5 : current.value >= count.value - 4 ? count.value : current.value + 2;
  for (let index = Math.max(1, start); index <= Math.min(count.value, end); index += 1) {
    picked.add(index);
  }
  const sorted = [...picked].sort((a, b) => a - b);
  const result: Array<number | 'leading-gap' | 'trailing-gap'> = [];
  for (const number of sorted) {
    const previous = result[result.length - 1];
    if (typeof previous === 'number' && number - previous === 2) result.push(previous + 1);
    else if (typeof previous === 'number' && number - previous > 2) {
      result.push(previous === 1 ? 'leading-gap' : 'trailing-gap');
    }
    result.push(number);
  }
  return result;
});
function change(page: number): void {
  if (page === current.value) return;
  if (page < current.value ? canGoBack.value : canGoForward.value) emit('update:page', page);
}

function label(page: number): string {
  return props.formatPageLabel?.(page) ?? `${props.pageLabel} ${page}`;
}
</script>

<template>
  <nav ref="navigation" class="ui-pagination" :aria-label="ariaLabel" :data-ui-radius="radius">
    <button
      type="button"
      class="ui-pagination__button"
      :aria-label="previousLabel"
      :disabled="!canGoBack"
      @click="change(current - 1)"
    >
      <span aria-hidden="true">‹</span>
    </button>
    <span
      v-if="count === undefined"
      class="ui-pagination__status"
      role="status"
      aria-current="page"
    >
      {{ label(current) }}
    </span>
    <div v-else ref="track" class="ui-pagination__pages">
      <span
        ref="indicator"
        class="ui-pagination__indicator"
        aria-hidden="true"
        data-ready="false"
      />
      <template v-for="entry in pages" :key="entry">
        <span
          v-if="typeof entry === 'string'"
          class="ui-pagination__ellipsis nv-appear"
          data-neoverse-motion="fade"
          aria-hidden="true"
          >…</span
        >
        <button
          v-else
          type="button"
          class="ui-pagination__button nv-appear"
          data-neoverse-motion="fade"
          :class="{ 'ui-pagination__button--current': current === entry }"
          :aria-label="label(entry)"
          :aria-current="current === entry ? 'page' : undefined"
          @click="change(entry)"
        >
          {{ entry }}
        </button>
      </template>
    </div>
    <button
      type="button"
      class="ui-pagination__button"
      :aria-label="nextLabel"
      :disabled="!canGoForward"
      @click="change(current + 1)"
    >
      <span aria-hidden="true">›</span>
    </button>
  </nav>
</template>
