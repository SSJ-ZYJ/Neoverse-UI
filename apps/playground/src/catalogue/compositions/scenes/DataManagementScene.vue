<script setup lang="ts">
import {
  type DataTableColumn,
  UiBadge,
  UiButton,
  UiCard,
  UiCollapse,
  UiDataTable,
  UiEmptyState,
  UiGrid,
  UiSearchBox,
  UiSegmentedControl,
  UiSelect,
  UiStack,
  UiStatCard,
  UiTag,
} from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import type { Locale } from '../../../content/playground-content';

const props = defineProps<{ locale: Locale }>();

interface ReleaseRecord extends Record<string, unknown> {
  id: string;
  name: string;
  category: 'layout' | 'motion' | 'forms';
  status: 'ready' | 'review' | 'draft';
  owner: string;
  updated: string;
}

const records: readonly ReleaseRecord[] = [
  {
    id: 'r1',
    name: 'UiSplitPane',
    category: 'layout',
    status: 'ready',
    owner: 'Core UI',
    updated: '12m ago',
  },
  {
    id: 'r2',
    name: 'UiGridItem',
    category: 'layout',
    status: 'ready',
    owner: 'Core UI',
    updated: '28m ago',
  },
  {
    id: 'r3',
    name: 'UiReveal',
    category: 'motion',
    status: 'ready',
    owner: 'Motion',
    updated: '1h ago',
  },
  {
    id: 'r4',
    name: 'UiTree',
    category: 'layout',
    status: 'review',
    owner: 'Navigation',
    updated: '2h ago',
  },
  {
    id: 'r5',
    name: 'UiCarousel',
    category: 'motion',
    status: 'review',
    owner: 'Display',
    updated: '3h ago',
  },
  {
    id: 'r6',
    name: 'UiFileUpload',
    category: 'forms',
    status: 'draft',
    owner: 'Forms',
    updated: '5h ago',
  },
];

const search = ref<HTMLElement | null>(null);
const query = ref('');
const statusFilter = ref<'all' | 'ready' | 'review' | 'draft'>('all');
const categoryFilter = ref<string>('all');
const selectedKeys = ref<string[]>(['r1']);

const copy = computed(() =>
  props.locale === 'zh'
    ? {
        total: '组件总数',
        ready: '已就绪',
        selected: '已选条目',
        searchPlaceholder: '搜索组件名称或负责人',
        statusLabel: '状态筛选',
        categoryLabel: '分类筛选',
        reset: '重置筛选',
        emptyTitle: '没有匹配的条目',
        emptyDescription: '尝试清空关键词或切换状态与分类筛选。',
        tableCaption: '发布准备数据表',
        columns: ['组件', '分类', '状态', '负责组', '更新时间'] as const,
        statuses: [
          { value: 'all', label: '全部' },
          { value: 'ready', label: '就绪' },
          { value: 'review', label: '评审中' },
          { value: 'draft', label: '草稿' },
        ] as const,
        categories: [
          { value: 'all', label: '全部分类' },
          { value: 'layout', label: '布局' },
          { value: 'motion', label: '动效' },
          { value: 'forms', label: '表单' },
        ] as const,
      }
    : {
        total: 'Total items',
        ready: 'Ready',
        selected: 'Selected',
        searchPlaceholder: 'Search component or owner',
        statusLabel: 'Status filter',
        categoryLabel: 'Category filter',
        reset: 'Reset filters',
        emptyTitle: 'No matching records',
        emptyDescription: 'Clear the search query or switch status and category filters.',
        tableCaption: 'Release readiness table',
        columns: ['Component', 'Category', 'Status', 'Owner', 'Updated'] as const,
        statuses: [
          { value: 'all', label: 'All' },
          { value: 'ready', label: 'Ready' },
          { value: 'review', label: 'Review' },
          { value: 'draft', label: 'Draft' },
        ] as const,
        categories: [
          { value: 'all', label: 'All categories' },
          { value: 'layout', label: 'Layout' },
          { value: 'motion', label: 'Motion' },
          { value: 'forms', label: 'Forms' },
        ] as const,
      },
);

const columns = computed<readonly DataTableColumn[]>(() => [
  { key: 'name', header: copy.value.columns[0], sortable: true },
  { key: 'category', header: copy.value.columns[1], sortable: true },
  { key: 'status', header: copy.value.columns[2], sortable: true },
  { key: 'owner', header: copy.value.columns[3] },
  { key: 'updated', header: copy.value.columns[4], align: 'end' },
]);

const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase();
  return records.filter((item) => {
    if (statusFilter.value !== 'all' && item.status !== statusFilter.value) return false;
    if (categoryFilter.value !== 'all' && item.category !== categoryFilter.value) return false;
    if (!needle) return true;
    return (
      item.name.toLowerCase().includes(needle) ||
      item.owner.toLowerCase().includes(needle) ||
      item.category.toLowerCase().includes(needle)
    );
  });
});

// The outgoing table keeps its last rows while the empty state unfolds.
const tableRows = computed<ReleaseRecord[]>((previous) =>
  filtered.value.length ? filtered.value : (previous ?? filtered.value),
);

function resetFromEmpty(): void {
  search.value?.querySelector('input')?.focus({ preventScroll: true });
  resetFilters();
}

function resetFilters(): void {
  query.value = '';
  statusFilter.value = 'all';
  categoryFilter.value = 'all';
}
</script>

<template>
  <UiStack :gap="4" data-composition-scene="data-management">
    <UiGrid :columns="{ base: 1, sm: 3 }" :gap="3">
      <UiStatCard :label="copy.total" :value="records.length" />
      <UiStatCard
        :label="copy.ready"
        :value="records.filter((item) => item.status === 'ready').length"
      />
      <UiStatCard :label="copy.selected" :value="selectedKeys.length" />
    </UiGrid>

    <UiCard>
      <UiStack :gap="4">
        <div class="flex flex-wrap items-center gap-3" data-filter-primary>
          <div ref="search" class="min-w-48 flex-1">
            <UiSearchBox v-model="query" :placeholder="copy.searchPlaceholder" />
          </div>
          <div class="w-full shrink-0 sm:w-44">
            <UiSelect
              v-model="categoryFilter"
              :options="copy.categories"
              :aria-label="copy.categoryLabel"
            />
          </div>
          <UiButton variant="ghost" size="sm" class="shrink-0" @click="resetFilters">
            {{ copy.reset }}
          </UiButton>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3" data-filter-secondary>
          <UiSegmentedControl
            v-model="statusFilter"
            :options="copy.statuses"
            :aria-label="copy.statusLabel"
            class="shrink-0"
          />
          <div class="flex flex-wrap items-center gap-2">
            <UiTag
              v-if="statusFilter !== 'all'"
              variant="info"
              removable
              @remove="statusFilter = 'all'"
            >
              {{ statusFilter }}
            </UiTag>
            <UiTag
              v-if="categoryFilter !== 'all'"
              variant="neutral"
              removable
              @remove="categoryFilter = 'all'"
            >
              {{ categoryFilter }}
            </UiTag>
            <UiBadge variant="neutral" size="sm">{{ filtered.length }}</UiBadge>
          </div>
        </div>

        <div class="min-w-0">
          <UiCollapse :open="filtered.length > 0">
            <UiDataTable
              :columns="columns"
              :rows="tableRows"
              row-key="id"
              selectable
              :selected-keys="selectedKeys"
              :page-size="4"
              :caption="copy.tableCaption"
              @update:selected-keys="(keys) => (selectedKeys = [...keys])"
            />
          </UiCollapse>
          <UiCollapse :open="filtered.length === 0">
            <UiEmptyState
              variant="subtle"
              :title="copy.emptyTitle"
              :description="copy.emptyDescription"
            >
              <template #action>
                <UiButton variant="secondary" size="sm" @click="resetFromEmpty">
                  {{ copy.reset }}
                </UiButton>
              </template>
            </UiEmptyState>
          </UiCollapse>
        </div>
      </UiStack>
    </UiCard>
  </UiStack>
</template>
