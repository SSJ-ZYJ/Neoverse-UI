import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  UiAppShell,
  UiContainer,
  UiDataTable,
  UiDatePicker,
  UiField,
  UiGrid,
  UiGridItem,
  UiScrollArea,
  UiSplitPane,
  UiStack,
  UiTimePicker,
} from '../../index.js';

test('time picker exposes the named time and locks the wheel trigger when read-only', () => {
  const html = renderToStaticMarkup(
    <UiTimePicker
      value="08:59"
      name="start"
      readOnly
      ariaLabel="Start"
      adjustLabel="Adjust start"
    />,
  );
  expect(html).toContain('value="08:59"');
  expect(html).toContain('name="start"');
  expect(html).toContain('aria-label="Adjust start"');
  expect(html).toMatch(/<input[^>]*readOnly/i);
  expect(html).toMatch(/<button[^>]*disabled/);
  expect(html).not.toContain('role="listbox"');
});

test('app shell preserves supplied landmarks and omits unused regions in static markup', () => {
  const markup = renderToStaticMarkup(
    <UiAppShell
      gap={0}
      header={<header>Dashboard</header>}
      sidebar={false}
      footer={<footer>Help</footer>}
    >
      <main id="content">
        <input aria-label="Draft" />
      </main>
    </UiAppShell>,
  );
  expect(markup.match(/<main\b/g)).toHaveLength(1);
  expect(markup).toContain('id="content"');
  expect(markup).toContain('--nv-layout-shell-gap:var(--neoverse-space-0)');
  expect(markup).not.toMatch(/ui-app-shell__(sidebar|aside)/);
  expect(markup.indexOf('<header>')).toBeLessThan(markup.indexOf('<main'));
  expect(markup.indexOf('<main')).toBeLessThan(markup.indexOf('<footer>'));
});

test('app shell emits placement only on the supplied regions', () => {
  const markup = renderToStaticMarkup(
    <UiAppShell
      sidebar={<nav>Navigation</nav>}
      sidebarPlacement={{ lg: 'stack', xl: 'side' }}
      asidePlacement="side"
    >
      <main>Draft</main>
    </UiAppShell>,
  );
  expect(markup).toContain(
    'class="ui-app-shell__sidebar" data-nv-shell-placement-lg="stack" data-nv-shell-placement-xl="side"',
  );
  expect(markup).not.toMatch(/ui-app-shell__aside|sidebarPlacement|asidePlacement|aria-hidden/);
  expect(markup.indexOf('<nav>')).toBeLessThan(markup.indexOf('<main>'));
});

const rows = [
  { id: 'a', name: 'Alpha', score: 3 },
  { id: 'b', name: 'Beta', score: 1 },
  { id: 'c', name: 'Gamma', score: 2 },
];
const columns = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'score', header: 'Score', sortable: true, align: 'end' as const },
];

const table = { rows, columns, rowKey: 'id' as const, pageSize: 2, selectable: true };

test('scroll area exposes a labelled viewport and a fixed header', () => {
  const html = renderToStaticMarkup(
    <UiScrollArea ariaLabel="Release notes" maxHeight="12rem" header="Changelog">
      <p>Long content</p>
    </UiScrollArea>,
  );
  expect(html).toMatch(/^<[^>]*data-neoverse-size-motion=""/);
  expect(html).toContain('data-orientation="vertical"');
  expect(html).toMatch(/<section[^>]*aria-label="Release notes"/);
  expect(html).not.toContain('aria-labelledby=');
  expect(html).toContain('tabindex="0"');
  expect(html).toContain('max-block-size:12rem');
  expect(html).toContain('Changelog');
});

test('an unlabelled scroll area uses its header or a fallback and keeps both rails local', () => {
  const titled = renderToStaticMarkup(<UiScrollArea header="Changelog" />);
  const id = titled.match(/<section[^>]*aria-labelledby="([^"]+)"/)?.[1];
  expect(id).toBeTruthy();
  expect(titled).toContain(`id="${id}" class="ui-scroll-area__header">Changelog</div>`);

  const plain = renderToStaticMarkup(<UiScrollArea ariaLabel="  " orientation="both" />);
  expect(plain).toMatch(/<section[^>]*aria-label="Scroll area"/);
  expect(plain).not.toContain('aria-labelledby=');
  expect(plain.match(/data-scrollbar-scope="container"/g)).toHaveLength(2);
  expect(plain).not.toContain('data-scrollbar-scope="document"');
});

test('data table renders sortable headers, rows, pagination, and selection', () => {
  const html = renderToStaticMarkup(
    <UiDataTable {...table} sortKey="score" sortDirection="asc" ariaLabel="Scores" />,
  );
  expect(html).toMatch(/^<[^>]*data-neoverse-size-motion=""/);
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
      {...table}
      defaultPage={2}
      formatPageLabel={(page, total) => `${total} 中の ${page} ページ目`}
      formatSelectRowLabel={(row, rowNumber) => `${row.name} (${rowNumber}) を選択`}
    />,
  );
  expect(html).toContain('>2 中の 2 ページ目<');
  expect(html).toContain('aria-label="Gamma (1) を選択"');
});

test('date fields label only the trigger and keep calendar and description IDs separate', () => {
  const html = renderToStaticMarkup(
    <UiField controlId="arrival" label="Arrival" description="Local time" message="Check date">
      {(attrs) => <UiDatePicker {...attrs} name="arrival" readOnly />}
    </UiField>,
  );
  expect(html.match(/id="arrival"/g)).toHaveLength(1);
  const button = html.match(/<button[^>]*id="arrival"[^>]*>/)?.[0];
  expect(button).toContain('aria-describedby="arrival-description arrival-message"');
  expect(button).toContain('aria-disabled="true"');
  const panelId = button?.match(/aria-controls="([^"]+)"/)?.[1];
  expect(panelId).not.toBe('arrival');
  expect(html).toContain(`id="${panelId}"`);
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

test('layout primitives render native structure and responsive values without hydration', () => {
  const markup = renderToStaticMarkup(
    <UiContainer as="main" width="reading" padded={false}>
      <UiStack direction={{ md: 'row' }}>
        <UiGrid as="ul" columns={{ md: 2 }} gap={0}>
          <li>First</li>
          <li>Second</li>
        </UiGrid>
      </UiStack>
    </UiContainer>,
  );
  expect(markup).toContain('<main class="ui-layout-container"');
  expect(markup).toContain('<ul class="ui-layout-grid"');
  expect(markup).toContain('<li>First</li><li>Second</li>');
  expect(markup).toContain('--nv-layout-direction-base:column');
  expect(markup).toContain('--nv-layout-direction-md:row');
  expect(markup).toContain('--nv-layout-tracks-sm:repeat(1, minmax(0, 1fr))');
  expect(markup).toContain('--nv-layout-tracks-md:repeat(2, minmax(0, 1fr))');
  expect(markup).not.toContain('data-surface');
});

test('container queries scope the sticky shell, grid, stack and split pane before hydration', () => {
  const markup = renderToStaticMarkup(
    <UiContainer queryScope>
      <UiAppShell responsiveTo="container" stickyHeader header={<header>Bar</header>}>
        <UiGrid
          responsiveTo="container"
          columns={{ base: 1, md: 4 }}
          rowGap={6}
          columnGap={2}
          align="center"
          justify="start"
          flow="row-dense"
        >
          <UiGridItem colSpan={{ base: 'full', md: 2 }} rowSpan={2} colStart={{ md: 2 }}>
            Featured
          </UiGridItem>
        </UiGrid>
        <UiStack responsiveTo="container" align="center" justify="between" wrap="wrap" />
        <UiSplitPane
          defaultSize={35}
          minPrimary={20}
          minSecondary={25}
          stackBelow="md"
          responsiveTo="container"
          ariaLabel="Split workspace"
          primary={<div>Primary pane</div>}
          secondary={<div>Secondary pane</div>}
        />
      </UiAppShell>
    </UiContainer>,
  );
  expect(markup).toContain('class="ui-layout-container ui-layout-query-scope"');
  expect(markup.match(/data-nv-layout-responsive="container"/g)).toHaveLength(4);
  expect(markup).not.toMatch(/queryScope|responsiveTo/);
  expect(markup).toContain('data-nv-shell-sticky-header=""');
  expect(markup).toContain('--nv-layout-row-gap-base:var(--neoverse-space-6)');
  expect(markup).toContain('--nv-layout-flow:row dense');
  expect(markup).toContain('ui-layout-grid-item');
  expect(markup).toContain('--nv-layout-col-end-md:span 2');
  expect(markup).toContain('--nv-layout-justify-base:space-between');
  expect(markup).toContain('--nv-layout-wrap-base:wrap');
  expect(markup).toContain('role="separator"');
  expect(markup).toContain('aria-orientation="vertical"');
  expect(markup).toContain('aria-valuemin="20"');
  expect(markup).toContain('aria-valuemax="75"');
  expect(markup).toContain('aria-valuenow="35"');
  expect(markup).toContain('data-nv-split-stack-below="md"');
});
