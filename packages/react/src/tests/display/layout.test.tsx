import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { UiDataTable, UiDatePicker, UiScrollArea, UiSidebar } from '../../index.js';

const rows = [
  { id: 'a', name: 'Alpha', score: 3 },
  { id: 'b', name: 'Beta', score: 1 },
  { id: 'c', name: 'Gamma', score: 2 },
];
const columns = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'score', header: 'Score', sortable: true, align: 'end' as const },
];

test('sidebar exposes its toggle and collapsed semantics', () => {
  const html = renderToStaticMarkup(
    <UiSidebar ariaLabel="Workspace" header={<strong>N</strong>} footer="Account">
      <a href="/overview">Home</a>
    </UiSidebar>,
  );
  expect(html).toContain('<aside class="ui-sidebar" aria-label="Workspace">');
  expect(html).toContain('aria-expanded="true"');
  expect(html).toContain('aria-label="Collapse sidebar"');
  expect(html).toContain('ui-sidebar__nav');
  expect(html).toContain('ui-navigation-selection');
  expect(html).toContain('ui-sidebar__footer');

  const plain = renderToStaticMarkup(
    <UiSidebar ariaLabel="Workspace" navigationIndicator={false}>
      <a href="/overview">Home</a>
    </UiSidebar>,
  );
  expect(plain).not.toContain('<span class="ui-navigation-selection"');
});

test('scroll area exposes a labelled viewport and a fixed header', () => {
  const html = renderToStaticMarkup(
    <UiScrollArea ariaLabel="Release notes" maxHeight="12rem" header="Changelog">
      <p>Long content</p>
    </UiScrollArea>,
  );
  expect(html).toContain('data-orientation="vertical"');
  expect(html).toMatch(/<section[^>]*aria-label="Release notes"/);
  expect(html).not.toContain('aria-labelledby=');
  expect(html).toContain('tabindex="0"');
  expect(html).toContain('max-block-size:12rem');
  expect(html).toContain('ui-scroll-area__header');
  expect(html.match(/<span class="ui-scroll-area__shadow/g)).toHaveLength(4);
});

test('an unlabelled scroll area uses its header or the generic fallback', () => {
  const titled = renderToStaticMarkup(<UiScrollArea header="Changelog" />);
  const id = titled.match(/<section[^>]*aria-labelledby="([^"]+)"/)?.[1];
  expect(id).toBeTruthy();
  expect(titled).toContain(`id="${id}" class="ui-scroll-area__header">Changelog</div>`);

  const plain = renderToStaticMarkup(<UiScrollArea ariaLabel="  " />);
  expect(plain).toMatch(/<section[^>]*aria-label="Scroll area"/);
  expect(plain).not.toContain('aria-labelledby=');
});

test('data table renders sortable headers, rows, pagination, and selection', () => {
  const html = renderToStaticMarkup(
    <UiDataTable
      rows={rows}
      columns={columns}
      rowKey="id"
      pageSize={2}
      selectable
      sortKey="score"
      sortDirection="asc"
      ariaLabel="Scores"
    />,
  );
  expect(html).toContain('aria-label="Scores"');
  expect(html).toContain('aria-sort="ascending"');
  expect(html).toContain('Beta');
  expect(html).toContain('Gamma');
  expect(html).not.toContain('Alpha');
  expect(html).toContain('Page 1 / 2');
  expect(html).toContain('aria-label="Select all rows"');
  expect(html).toContain('aria-label="Next page"');
});

test('data table formats page status and names the selection control from its row', () => {
  const html = renderToStaticMarkup(
    <UiDataTable
      rows={rows}
      columns={columns}
      rowKey="id"
      pageSize={2}
      defaultPage={2}
      selectable
      formatPageLabel={(page, total) => `${total} 中の ${page} ページ目`}
      formatSelectRowLabel={(row, rowNumber) => `${row.name} (${rowNumber}) を選択`}
    />,
  );
  expect(html).toContain('>2 中の 2 ページ目<');
  expect(html).toContain('aria-label="Gamma (1) を選択"');
});

test('date picker renders the field and a native calendar grid', () => {
  const html = renderToStaticMarkup(
    <UiDatePicker value="2026-11-15" ariaLabel="Start date" locale="en-US" min="2026-11-10" />,
  );
  expect(html).toContain('aria-haspopup="dialog"');
  expect(html).toContain('Nov 15, 2026');
  expect(html).toContain('ui-date-picker__grid');
  expect(html.match(/ui-date-picker__day/g)).toHaveLength(42);
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain('aria-label="Clear date"');
  expect(html).toMatch(/<tr><th[^>]*>Sun<\/th>/);
  expect(html).toMatch(/<tbody><tr><td><button[^>]*>1<\/button>/);
});

test('date picker respects an explicit weekday over the locale week start', () => {
  const html = renderToStaticMarkup(
    <UiDatePicker value="2026-11-15" locale="en-US" firstDayOfWeek={6} />,
  );
  expect(html).toMatch(/<tr><th[^>]*>Sat<\/th>/);
  expect(html).toMatch(/<tbody><tr><td><button[^>]*>31<\/button>/);
});
