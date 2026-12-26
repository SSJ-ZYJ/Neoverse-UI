<script setup lang="ts">
import { attachLayoutReflow } from '@neoverse-ui/motion';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { DataTableColumn, DataTableProps, DataTableSortDirection } from '../../types';
import UiTable from '../display/UiTable.vue';
import UiCheckbox from '../forms/UiCheckbox.vue';

const props = withDefaults(defineProps<DataTableProps>(), {
  caption: undefined,
  ariaLabel: undefined,
  selectable: false,
  selectedKeys: undefined,
  defaultSelectedKeys: () => [],
  pageSize: 10,
  page: undefined,
  defaultPage: 1,
  sortKey: undefined,
  sortDirection: undefined,
  defaultSortKey: '',
  defaultSortDirection: 'asc',
  emptyLabel: 'No rows',
  stickyHeader: false,
  previousLabel: 'Previous page',
  nextLabel: 'Next page',
  pageLabel: 'Page',
  selectedLabel: 'selected',
  selectAllLabel: 'Select all rows',
  selectRowLabel: 'Select row',
});
const emit = defineEmits<{
  'update:selectedKeys': [value: string[]];
  selectionChange: [value: string[]];
  'update:page': [value: number];
  pageChange: [value: number];
  'update:sortKey': [value: string];
  'update:sortDirection': [value: DataTableSortDirection];
  sortChange: [value: { key: string; direction: DataTableSortDirection }];
}>();

const body = ref<HTMLTableSectionElement | null>(null);
let stopReflow: (() => void) | undefined;
onMounted(() => {
  if (body.value) stopReflow = attachLayoutReflow(body.value, body.value, 'tr');
});
onBeforeUnmount(() => stopReflow?.());

const internalSelected = ref<string[]>([...props.defaultSelectedKeys]);
const internalPage = ref(props.defaultPage);
const internalSortKey = ref(props.defaultSortKey);
const internalSortDirection = ref<DataTableSortDirection>(props.defaultSortDirection);

const selectedKeys = computed(() => props.selectedKeys ?? internalSelected.value);
const resolvedPage = computed(() => props.page ?? internalPage.value);
const resolvedSortKey = computed(() => props.sortKey ?? internalSortKey.value);
const resolvedSortDirection = computed(() => props.sortDirection ?? internalSortDirection.value);

function rowKeyOf(row: Record<string, unknown>, index: number) {
  if (typeof props.rowKey === 'function') return props.rowKey(row, index);
  return String(row[props.rowKey] ?? index);
}

function cellValue(row: Record<string, unknown>, column: DataTableColumn) {
  return row[column.key];
}

function formatCell(row: Record<string, unknown>, column: DataTableColumn) {
  const value = cellValue(row, column);
  return column.format ? column.format(value, row) : String(value ?? '');
}

const sortedRows = computed(() => {
  const key = resolvedSortKey.value;
  if (key === '') return [...props.rows];
  const direction = resolvedSortDirection.value === 'asc' ? 1 : -1;
  return [...props.rows].sort((first, second) => {
    const a = cellValue(first, { key } as DataTableColumn);
    const b = cellValue(second, { key } as DataTableColumn);
    if (typeof a === 'number' && typeof b === 'number') return (a - b) * direction;
    return String(a ?? '').localeCompare(String(b ?? ''), undefined, { numeric: true }) * direction;
  });
});

const totalPages = computed(() =>
  props.pageSize > 0 ? Math.max(1, Math.ceil(sortedRows.value.length / props.pageSize)) : 1,
);
const currentPage = computed(() => Math.min(totalPages.value, Math.max(1, resolvedPage.value)));
const pageRows = computed(() => {
  if (props.pageSize <= 0) return sortedRows.value;
  const start = (currentPage.value - 1) * props.pageSize;
  return sortedRows.value.slice(start, start + props.pageSize);
});
const pageKeys = computed(() => pageRows.value.map((row, index) => rowKeyOf(row, index)));
const selectedSet = computed(() => new Set(selectedKeys.value));
const allSelected = computed(
  () => pageKeys.value.length > 0 && pageKeys.value.every((key) => selectedSet.value.has(key)),
);

function setSelected(next: string[]) {
  if (props.selectedKeys === undefined) internalSelected.value = next;
  emit('update:selectedKeys', next);
  emit('selectionChange', next);
}

function toggleAll(checked: boolean) {
  const next = new Set(selectedKeys.value);
  for (const key of pageKeys.value) {
    if (checked) next.add(key);
    else next.delete(key);
  }
  setSelected([...next]);
}

function toggleRow(key: string, checked: boolean) {
  const next = new Set(selectedKeys.value);
  if (checked) next.add(key);
  else next.delete(key);
  setSelected([...next]);
}

function setPage(next: number) {
  const bounded = Math.min(totalPages.value, Math.max(1, next));
  if (props.page === undefined) internalPage.value = bounded;
  emit('update:page', bounded);
  emit('pageChange', bounded);
}

function toggleSort(column: DataTableColumn) {
  if (!column.sortable) return;
  const nextDirection: DataTableSortDirection =
    resolvedSortKey.value === column.key && resolvedSortDirection.value === 'asc' ? 'desc' : 'asc';
  if (props.sortKey === undefined) internalSortKey.value = column.key;
  if (props.sortDirection === undefined) internalSortDirection.value = nextDirection;
  emit('update:sortKey', column.key);
  emit('update:sortDirection', nextDirection);
  emit('sortChange', { key: column.key, direction: nextDirection });
  if (props.page === undefined) internalPage.value = 1;
  emit('update:page', 1);
  emit('pageChange', 1);
}

function ariaSort(column: DataTableColumn) {
  if (!column.sortable) return undefined;
  if (resolvedSortKey.value !== column.key) return 'none';
  return resolvedSortDirection.value === 'asc' ? 'ascending' : 'descending';
}

watch(
  () => props.pageSize,
  () => setPage(1),
);
</script>

<template>
  <div
    class="ui-data-table"
    data-neoverse-size-motion
    :data-sticky="props.stickyHeader ? '' : undefined"
  >
    <div v-if="props.selectable || $slots.toolbar" class="ui-data-table__toolbar">
      <slot name="toolbar" />
      <span v-if="props.selectable" class="ui-data-table__summary">
        {{ selectedKeys.length }} {{ props.selectedLabel }}
      </span>
    </div>

    <UiTable class="ui-data-table__table" :caption="props.caption" :aria-label="props.ariaLabel">
      <thead>
        <tr>
          <th v-if="props.selectable" class="ui-data-table__selection" scope="col">
            <UiCheckbox
              :model-value="allSelected"
              :aria-label="props.selectAllLabel"
              @update:model-value="toggleAll"
            />
          </th>
          <th
            v-for="column in props.columns"
            :key="column.key"
            scope="col"
            :aria-sort="ariaSort(column)"
            :data-align="column.align"
          >
            <button
              v-if="column.sortable"
              class="ui-data-table__sort"
              data-neoverse-size-motion
              type="button"
              :data-direction="resolvedSortKey === column.key ? resolvedSortDirection : undefined"
              @click="toggleSort(column)"
            >
              <span data-neoverse-size-motion-label>{{ column.header }}</span>
              <svg class="ui-data-table__sort-glyph" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            <template v-else>{{ column.header }}</template>
          </th>
        </tr>
      </thead>
      <tbody ref="body">
        <tr
          v-for="(row, index) in pageRows"
          :key="`${currentPage}:${pageKeys[index]}`"
          class="nv-appear"
          data-neoverse-motion-content
        >
          <td v-if="props.selectable" class="ui-data-table__selection">
            <UiCheckbox
              :model-value="selectedSet.has(rowKeyOf(row, index))"
              :aria-label="
                props.formatSelectRowLabel?.(row, index + 1) ??
                `${props.selectRowLabel} ${index + 1}`
              "
              @update:model-value="(checked) => toggleRow(rowKeyOf(row, index), checked)"
            />
          </td>
          <td
            v-for="column in props.columns"
            :key="column.key"
            class="ui-data-table__cell"
            data-neoverse-content-reveal
            :data-align="column.align"
          >
            {{ formatCell(row, column) }}
          </td>
        </tr>
        <tr v-if="pageRows.length === 0">
          <td
            class="ui-data-table__empty"
            :colspan="props.columns.length + (props.selectable ? 1 : 0)"
          >
            <span class="nv-appear" data-neoverse-motion="rise">{{ props.emptyLabel }}</span>
          </td>
        </tr>
      </tbody>
    </UiTable>

    <div v-if="totalPages > 1" class="ui-data-table__footer">
      <span
        :key="currentPage"
        class="ui-data-table__page-info nv-appear"
        data-neoverse-motion="rise"
      >
        {{
          props.formatPageLabel?.(currentPage, totalPages) ??
          `${props.pageLabel} ${currentPage} / ${totalPages}`
        }}
      </span>
      <div class="ui-data-table__pager">
        <button
          class="ui-data-table__page"
          type="button"
          :aria-label="props.previousLabel"
          :title="props.previousLabel"
          :disabled="currentPage <= 1"
          @click="setPage(currentPage - 1)"
        >
          <svg class="ui-data-table__page-glyph" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m15 6-6 6 6 6" />
          </svg>
        </button>
        <button
          class="ui-data-table__page"
          type="button"
          :aria-label="props.nextLabel"
          :title="props.nextLabel"
          :disabled="currentPage >= totalPages"
          @click="setPage(currentPage + 1)"
        >
          <svg class="ui-data-table__page-glyph" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>
