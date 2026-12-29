<script setup lang="ts">
import {
  type DataTableColumn,
  UiButton,
  UiCollapse,
  UiDataTable,
  UiEmptyState,
  UiSearchBox,
  UiSegmentedControl,
  UiSelect,
  UiStack,
  UiTag,
} from '@neoverse-ui/vue';
import { computed, ref, watch } from 'vue';
import { type Locale, localize, localized } from '../../../content/playground-content';
import { vRails } from '../../../runtime/scrollbars';

const props = defineProps<{ locale: Locale }>();
const statuses = {
  all: localized('All', '全部'),
  ready: localized('Ready', '就绪'),
  review: localized('Review', '评审中'),
  draft: localized('Draft', '草稿'),
};
const categories = {
  all: localized('All categories', '全部分类'),
  layout: localized('Layout', '布局'),
  motion: localized('Motion', '动效'),
  forms: localized('Forms', '表单'),
};
const records = [
  { name: 'UiSplitPane', category: 'layout', status: 'ready', owner: 'Core UI', minutes: 12 },
  { name: 'UiGridItem', category: 'layout', status: 'ready', owner: 'Core UI', minutes: 28 },
  { name: 'UiReveal', category: 'motion', status: 'ready', owner: 'Motion', minutes: 60 },
  { name: 'UiTree', category: 'layout', status: 'review', owner: 'Navigation', minutes: 120 },
  { name: 'UiCarousel', category: 'motion', status: 'review', owner: 'Display', minutes: 180 },
  { name: 'UiFileUpload', category: 'forms', status: 'draft', owner: 'Forms', minutes: 300 },
] as const;
const search = ref<HTMLElement>();
const query = ref('');
const status = ref<keyof typeof statuses>('all');
const category = ref<keyof typeof categories>('all');
const selected = ref<string[]>([]);
const page = ref(1);
watch([query, status, category], () => {
  page.value = 1;
});

const copy = computed(() =>
  props.locale === 'zh'
    ? {
        search: '搜索组件名或负责组',
        clear: '清空搜索',
        status: '状态筛选',
        category: '分类筛选',
        reset: '重置筛选',
        empty: '没有匹配的组件',
        hint: '更换搜索词，或清除筛选条件。',
        caption: '发布清单',
        columns: ['组件', '分类', '状态', '负责组', '上次更新'] as const,
        selected: '项已选',
        selectAll: '选择本页全部组件',
        select: '选择',
        previous: '上一页',
        next: '下一页',
        page: '页码',
        deselect: '取消选择',
      }
    : {
        search: 'Search component or owner',
        clear: 'Clear search',
        status: 'Status filter',
        category: 'Category filter',
        reset: 'Reset filters',
        empty: 'No matching components',
        hint: 'Try another keyword or clear the filters.',
        caption: 'Release queue',
        columns: ['Component', 'Category', 'Status', 'Owner', 'Last updated'] as const,
        selected: 'selected',
        selectAll: 'Select all components on this page',
        select: 'Select',
        previous: 'Previous page',
        next: 'Next page',
        page: 'Page',
        deselect: 'Clear selection',
      },
);
const statusOptions = computed(() =>
  Object.entries(statuses).map(([value, label]) => ({
    value,
    label: localize(label, props.locale),
  })),
);
const categoryOptions = computed(() =>
  Object.entries(categories).map(([value, label]) => ({
    value,
    label: localize(label, props.locale),
  })),
);
const columns = computed<readonly DataTableColumn[]>(() => [
  { key: 'name', header: copy.value.columns[0], sortable: true },
  { key: 'categoryLabel', header: copy.value.columns[1], sortable: true },
  { key: 'statusLabel', header: copy.value.columns[2], sortable: true },
  { key: 'owner', header: copy.value.columns[3] },
  { key: 'updated', header: copy.value.columns[4], align: 'end' },
]);
const rows = computed(() => {
  const time = new Intl.RelativeTimeFormat(props.locale, { style: 'short' });
  return records.map((item) => ({
    name: item.name,
    owner: item.owner,
    category: item.category,
    status: item.status,
    categoryLabel: localize(categories[item.category], props.locale),
    statusLabel: localize(statuses[item.status], props.locale),
    updated:
      item.minutes < 60
        ? time.format(-item.minutes, 'minute')
        : time.format(-item.minutes / 60, 'hour'),
  }));
});
const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase();
  return rows.value.filter(
    (item) =>
      (status.value === 'all' || item.status === status.value) &&
      (category.value === 'all' || item.category === category.value) &&
      (!needle ||
        item.name.toLowerCase().includes(needle) ||
        item.owner.toLowerCase().includes(needle)),
  );
});
// The outgoing table keeps its last rows while the empty state unfolds.
const tableRows = computed<typeof rows.value>((previous) =>
  filtered.value.length ? filtered.value : (previous ?? filtered.value),
);

function resetFilters() {
  query.value = '';
  status.value = 'all';
  category.value = 'all';
  search.value?.querySelector('input')?.focus({ preventScroll: true });
}
</script>

<template>
  <UiStack :gap="4" class="px-3" data-composition-scene="data-management">
    <div class="flex flex-wrap items-center gap-3" data-filter-primary>
      <div ref="search" class="min-w-0 grow basis-64">
        <UiSearchBox
          v-model="query"
          :placeholder="copy.search"
          :aria-label="copy.search"
          :clear-label="copy.clear"
        />
      </div>
      <div class="min-w-0 grow basis-40 sm:grow-0">
        <UiSelect v-model="category" :options="categoryOptions" :aria-label="copy.category" />
      </div>
      <UiButton variant="ghost" size="sm" @click="resetFilters">{{ copy.reset }}</UiButton>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-3" data-filter-secondary>
      <div v-rails:horizontal class="playground-scroll-strip">
        <UiSegmentedControl
          v-model="status"
          size="sm"
          :options="statusOptions"
          :aria-label="copy.status"
        />
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <UiTag v-if="category !== 'all'" removable @remove="category = 'all'">
          {{ localize(categories[category], props.locale) }}
        </UiTag>
        <output class="text-body-sm text-secondary tabular-nums"
          >{{ filtered.length }} / {{ records.length }}</output
        >
      </div>
    </div>
    <div class="min-w-0">
      <UiCollapse :open="filtered.length > 0">
        <UiDataTable
          v-model:page="page"
          v-model:selected-keys="selected"
          :columns="columns"
          :rows="tableRows"
          row-key="name"
          selectable
          :page-size="4"
          :caption="copy.caption"
          :previous-label="copy.previous"
          :next-label="copy.next"
          :page-label="copy.page"
          :selected-label="copy.selected"
          :select-all-label="copy.selectAll"
          :format-select-row-label="(row) => `${copy.select} ${row.name}`"
        >
          <template #toolbar>
            <UiButton v-if="selected.length" variant="ghost" size="sm" @click="selected = []">
              {{ copy.deselect }}
            </UiButton>
          </template>
        </UiDataTable>
      </UiCollapse>
      <UiCollapse :open="!filtered.length">
        <UiEmptyState :title="copy.empty" :description="copy.hint">
          <template #action>
            <UiButton variant="secondary" size="sm" @click="resetFilters">{{
              copy.reset
            }}</UiButton>
          </template>
        </UiEmptyState>
      </UiCollapse>
    </div>
  </UiStack>
</template>
