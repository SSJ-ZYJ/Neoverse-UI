import { attachLayoutReflow } from '@neoverse-ui/motion';
import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { mergeClassNames } from '../../internal.js';
import { UiCheckbox } from '../forms/checkbox.js';
import { UiTable } from './table.js';

export type DataTableSortDirection = 'asc' | 'desc';

export interface UiDataTableColumn<Row = Record<string, unknown>> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'start' | 'center' | 'end';
  format?: (value: unknown, row: Row) => string;
}

export interface UiDataTableProps<Row extends Record<string, unknown>> {
  columns: readonly UiDataTableColumn<Row>[];
  rows: readonly Row[];
  rowKey: string | ((row: Row, index: number) => string);
  caption?: string;
  ariaLabel?: string;
  selectable?: boolean;
  selectedKeys?: readonly string[];
  defaultSelectedKeys?: readonly string[];
  pageSize?: number;
  page?: number;
  defaultPage?: number;
  sortKey?: string;
  sortDirection?: DataTableSortDirection;
  defaultSortKey?: string;
  defaultSortDirection?: DataTableSortDirection;
  emptyLabel?: string;
  stickyHeader?: boolean;
  previousLabel?: string;
  nextLabel?: string;
  pageLabel?: string;
  formatPageLabel?: (page: number, totalPages: number) => string;
  selectedLabel?: string;
  selectAllLabel?: string;
  selectRowLabel?: string;
  /** Name a row's selection checkbox. The row number starts at one on each page. */
  formatSelectRowLabel?: (row: Row, rowNumber: number) => string;
  toolbar?: ReactNode;
  className?: string;
  onSelectedKeysChange?: (keys: string[]) => void;
  onSelectionChange?: (keys: string[]) => void;
  onPageChange?: (page: number) => void;
  onSortChange?: (sort: { key: string; direction: DataTableSortDirection }) => void;
}

export function UiDataTable<Row extends Record<string, unknown>>({
  columns,
  rows,
  rowKey,
  caption,
  ariaLabel,
  selectable = false,
  selectedKeys,
  defaultSelectedKeys = [],
  pageSize = 10,
  page,
  defaultPage = 1,
  sortKey,
  sortDirection,
  defaultSortKey = '',
  defaultSortDirection = 'asc',
  emptyLabel = 'No rows',
  stickyHeader = false,
  previousLabel = 'Previous page',
  nextLabel = 'Next page',
  pageLabel = 'Page',
  formatPageLabel,
  selectedLabel = 'selected',
  selectAllLabel = 'Select all rows',
  selectRowLabel = 'Select row',
  formatSelectRowLabel,
  toolbar,
  className = '',
  onSelectedKeysChange,
  onSelectionChange,
  onPageChange,
  onSortChange,
}: UiDataTableProps<Row>) {
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (body) return attachLayoutReflow(body, body, 'tr');
  }, []);

  const [internalSelected, setInternalSelected] = useState<string[]>([...defaultSelectedKeys]);
  const [internalPage, setInternalPage] = useState(defaultPage);
  const [internalSortKey, setInternalSortKey] = useState(defaultSortKey);
  const [internalSortDirection, setInternalSortDirection] =
    useState<DataTableSortDirection>(defaultSortDirection);

  const selected = selectedKeys ?? internalSelected;
  const resolvedPage = page ?? internalPage;
  const resolvedSortKey = sortKey ?? internalSortKey;
  const resolvedSortDirection = sortDirection ?? internalSortDirection;

  function rowKeyOf(row: Row, index: number) {
    if (typeof rowKey === 'function') return rowKey(row, index);
    return String(row[rowKey] ?? index);
  }

  function cellValue(row: Row, key: string) {
    return row[key];
  }

  function formatCell(row: Row, column: UiDataTableColumn<Row>) {
    const value = cellValue(row, column.key);
    return column.format ? column.format(value, row) : String(value ?? '');
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: sorting reads the current rows and resolved sort state.
  const sortedRows = useMemo(() => {
    if (resolvedSortKey === '') return [...rows];
    const direction = resolvedSortDirection === 'asc' ? 1 : -1;
    return [...rows].sort((first, second) => {
      const a = cellValue(first, resolvedSortKey);
      const b = cellValue(second, resolvedSortKey);
      if (typeof a === 'number' && typeof b === 'number') return (a - b) * direction;
      return (
        String(a ?? '').localeCompare(String(b ?? ''), undefined, { numeric: true }) * direction
      );
    });
  }, [rows, resolvedSortKey, resolvedSortDirection]);

  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(sortedRows.length / pageSize)) : 1;
  const currentPage = Math.min(totalPages, Math.max(1, resolvedPage));
  const pageRows =
    pageSize > 0
      ? sortedRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)
      : sortedRows;
  const pageKeys = pageRows.map((row, index) => rowKeyOf(row, index));
  const selectedSet = new Set(selected);
  const allSelected = pageKeys.length > 0 && pageKeys.every((key) => selectedSet.has(key));

  function setSelected(next: string[]) {
    if (selectedKeys === undefined) setInternalSelected(next);
    onSelectedKeysChange?.(next);
    onSelectionChange?.(next);
  }

  function toggleAll(checked: boolean) {
    const next = new Set(selected);
    for (const key of pageKeys) {
      if (checked) next.add(key);
      else next.delete(key);
    }
    setSelected([...next]);
  }

  function toggleRow(key: string, checked: boolean) {
    const next = new Set(selected);
    if (checked) next.add(key);
    else next.delete(key);
    setSelected([...next]);
  }

  function setPage(next: number) {
    const bounded = Math.min(totalPages, Math.max(1, next));
    if (page === undefined) setInternalPage(bounded);
    onPageChange?.(bounded);
  }

  function toggleSort(column: UiDataTableColumn<Row>) {
    if (!column.sortable) return;
    const nextDirection: DataTableSortDirection =
      resolvedSortKey === column.key && resolvedSortDirection === 'asc' ? 'desc' : 'asc';
    if (sortKey === undefined) setInternalSortKey(column.key);
    if (sortDirection === undefined) setInternalSortDirection(nextDirection);
    onSortChange?.({ key: column.key, direction: nextDirection });
    if (page === undefined) setInternalPage(1);
    onPageChange?.(1);
  }

  function ariaSort(column: UiDataTableColumn<Row>) {
    if (!column.sortable) return undefined;
    if (resolvedSortKey !== column.key) return 'none' as const;
    return resolvedSortDirection === 'asc' ? ('ascending' as const) : ('descending' as const);
  }

  return (
    <div
      className={mergeClassNames('ui-data-table', className)}
      data-neoverse-size-motion=""
      data-sticky={stickyHeader ? '' : undefined}
    >
      {selectable || toolbar ? (
        <div className="ui-data-table__toolbar">
          {toolbar}
          {selectable ? (
            <span className="ui-data-table__summary">
              {selected.length} {selectedLabel}
            </span>
          ) : null}
        </div>
      ) : null}

      <UiTable className="ui-data-table__table" caption={caption} aria-label={ariaLabel}>
        <thead>
          <tr>
            {selectable ? (
              <th className="ui-data-table__selection" scope="col">
                <UiCheckbox
                  checked={allSelected}
                  aria-label={selectAllLabel}
                  onCheckedChange={toggleAll}
                />
              </th>
            ) : null}
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                aria-sort={ariaSort(column)}
                data-align={column.align}
              >
                {column.sortable ? (
                  <button
                    className="ui-data-table__sort"
                    type="button"
                    data-neoverse-size-motion=""
                    data-direction={
                      resolvedSortKey === column.key ? resolvedSortDirection : undefined
                    }
                    onClick={() => toggleSort(column)}
                  >
                    <span data-neoverse-size-motion-label="">{column.header}</span>
                    <svg
                      className="ui-data-table__sort-glyph"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody ref={bodyRef}>
          {pageRows.map((row, index) => {
            const key = rowKeyOf(row, index);
            return (
              <tr
                key={`${currentPage}:${key}`}
                className="nv-appear"
                data-neoverse-motion-content=""
              >
                {selectable ? (
                  <td className="ui-data-table__selection">
                    <UiCheckbox
                      checked={selectedSet.has(key)}
                      aria-label={
                        formatSelectRowLabel?.(row, index + 1) ?? `${selectRowLabel} ${index + 1}`
                      }
                      onCheckedChange={(checked) => toggleRow(key, checked)}
                    />
                  </td>
                ) : null}
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className="ui-data-table__cell"
                    data-neoverse-content-reveal=""
                    data-align={column.align}
                  >
                    {formatCell(row, column)}
                  </td>
                ))}
              </tr>
            );
          })}
          {pageRows.length === 0 ? (
            <tr>
              <td className="ui-data-table__empty" colSpan={columns.length + (selectable ? 1 : 0)}>
                <span className="nv-appear" data-neoverse-motion="rise">
                  {emptyLabel}
                </span>
              </td>
            </tr>
          ) : null}
        </tbody>
      </UiTable>

      {totalPages > 1 ? (
        <div className="ui-data-table__footer">
          <span
            key={currentPage}
            className="ui-data-table__page-info nv-appear"
            data-neoverse-motion="rise"
          >
            {formatPageLabel?.(currentPage, totalPages) ??
              `${pageLabel} ${currentPage} / ${totalPages}`}
          </span>
          <div className="ui-data-table__pager">
            <button
              className="ui-data-table__page"
              type="button"
              aria-label={previousLabel}
              title={previousLabel}
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
            >
              <svg className="ui-data-table__page-glyph" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m15 6-6 6 6 6" />
              </svg>
            </button>
            <button
              className="ui-data-table__page"
              type="button"
              aria-label={nextLabel}
              title={nextLabel}
              disabled={currentPage >= totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              <svg className="ui-data-table__page-glyph" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
