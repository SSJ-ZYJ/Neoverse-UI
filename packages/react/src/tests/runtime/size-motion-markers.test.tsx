import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  UiBreadcrumb,
  UiCard,
  UiDataTable,
  UiDivider,
  UiDropdownMenu,
  UiEmptyState,
  UiHoverCard,
  UiInputGroup,
  UiNotice,
  UiPopover,
  UiProgress,
  UiScrollArea,
  UiSearchBox,
  UiSegmentedControl,
  UiSpinner,
  UiStatCard,
  UiStepFlow,
  UiSurface,
  UiTable,
  UiTableOfContents,
  UiTag,
  UiTerminalSurface,
  UiTimeline,
  UiTooltipSurface,
} from '../../index';

test('cards and surfaces emit opt-outable size-motion markers while surface="none" omits them', () => {
  expect(renderToStaticMarkup(<UiCard>Card</UiCard>)).toContain('data-neoverse-size-motion');
  expect(
    renderToStaticMarkup(<UiCard data-neoverse-size-motion={undefined}>Opt-out</UiCard>),
  ).not.toContain('data-neoverse-size-motion');

  expect(renderToStaticMarkup(<UiSurface>Plain</UiSurface>)).not.toContain(
    'data-neoverse-size-motion',
  );
  expect(renderToStaticMarkup(<UiSurface surface="auto">Visible</UiSurface>)).toContain(
    'data-neoverse-size-motion',
  );
  expect(
    renderToStaticMarkup(
      <UiSurface surface="none" data-neoverse-size-motion="">
        Opt-in
      </UiSurface>,
    ),
  ).toContain('data-neoverse-size-motion');
  expect(
    renderToStaticMarkup(
      <UiSurface surface="auto" data-neoverse-size-motion={undefined}>
        Opt-out
      </UiSurface>,
    ),
  ).not.toContain('data-neoverse-size-motion');
});

test('UiTerminalSurface keeps its root opted out of UiSurface size motion', () => {
  const html = renderToStaticMarkup(<UiTerminalSurface title="Shell">ready</UiTerminalSurface>);
  expect(html).not.toMatch(/^<section[^>]*data-neoverse-size-motion/);
});

test('composite surfaces, display, feedback, forms, navigation, and overlay triggers emit size-motion markers', () => {
  expect(renderToStaticMarkup(<UiStatCard label="Stars" value={42} />)).toContain(
    'data-neoverse-size-motion',
  );
  expect(renderToStaticMarkup(<UiEmptyState title="Empty" variant="outlined" />)).toContain(
    'data-neoverse-size-motion',
  );
  expect(renderToStaticMarkup(<UiScrollArea ariaLabel="Notes">Hi</UiScrollArea>)).toContain(
    'data-neoverse-size-motion',
  );
  expect(renderToStaticMarkup(<UiNotice>Notice</UiNotice>)).toContain('data-neoverse-size-motion');

  const tagHtml = renderToStaticMarkup(<UiTag interactive>Tag</UiTag>);
  expect(tagHtml).toContain('data-neoverse-size-motion');
  expect(tagHtml).toContain('data-neoverse-size-motion-label');

  const tableHtml = renderToStaticMarkup(
    <UiTable>
      <tbody>
        <tr>
          <td>A</td>
        </tr>
      </tbody>
    </UiTable>,
  );
  expect(tableHtml).toContain(
    'ui-table-region" data-ui-table-region="" data-neoverse-size-motion=""',
  );

  const dataTableHtml = renderToStaticMarkup(
    <UiDataTable
      columns={[{ key: 'name', header: 'Name' }]}
      rows={[{ id: '1', name: 'A' }]}
      rowKey="id"
    />,
  );
  expect(dataTableHtml).toContain('class="ui-data-table" data-neoverse-size-motion=""');

  const timelineHtml = renderToStaticMarkup(<UiTimeline items={[{ id: '1', title: 'Step' }]} />);
  expect(timelineHtml.match(/data-neoverse-size-motion/g)).toHaveLength(2);

  expect(renderToStaticMarkup(<UiProgress value={50} />)).toContain('data-neoverse-size-motion');

  const spinnerHtml = renderToStaticMarkup(<UiSpinner label="Loading" />);
  expect(spinnerHtml).toContain('data-neoverse-size-motion');
  expect(spinnerHtml).toContain('data-neoverse-size-motion-label');

  const segmentedHtml = renderToStaticMarkup(
    <UiSegmentedControl
      options={[
        { value: 'solid', label: 'Solid' },
        { value: 'frosted', label: 'Frosted' },
      ]}
    />,
  );
  expect(segmentedHtml).toContain('ui-segmented-control__label" data-neoverse-size-motion-label');

  expect(renderToStaticMarkup(<UiDivider />)).toContain('data-neoverse-size-motion');
  expect(
    renderToStaticMarkup(
      <UiInputGroup ariaLabel="Group">
        <input />
      </UiInputGroup>,
    ),
  ).toContain('data-neoverse-size-motion');
  expect(renderToStaticMarkup(<UiSearchBox />)).toContain('data-neoverse-size-motion');
  expect(renderToStaticMarkup(<UiBreadcrumb items={[{ label: 'Home', href: '/' }]} />)).toContain(
    'data-neoverse-size-motion',
  );

  const stepFlowHtml = renderToStaticMarkup(
    <UiStepFlow items={[{ id: '1', title: 'Build', status: 'current' }]} />,
  );
  expect(stepFlowHtml.match(/data-neoverse-size-motion/g)).toHaveLength(2);

  expect(
    renderToStaticMarkup(
      <UiTableOfContents ariaLabel="TOC" items={[{ id: 'intro', label: 'Intro' }]} />,
    ),
  ).toContain('data-neoverse-size-motion');
  expect(renderToStaticMarkup(<UiTooltipSurface>Hint</UiTooltipSurface>)).toContain(
    'data-neoverse-size-motion',
  );
  expect(
    renderToStaticMarkup(
      <UiPopover ariaLabel="Details" trigger="Open">
        Body
      </UiPopover>,
    ),
  ).toMatch(/ui-popover__trigger[^>]*data-neoverse-size-motion/);
  expect(
    renderToStaticMarkup(
      <UiDropdownMenu ariaLabel="Menu" trigger="Menu" items={[{ id: 'a', label: 'A' }]} />,
    ),
  ).toMatch(/ui-dropdown-menu__trigger[^>]*data-neoverse-size-motion/);
  expect(
    renderToStaticMarkup(
      <UiHoverCard ariaLabel="Preview" trigger="Preview">
        Body
      </UiHoverCard>,
    ),
  ).toMatch(/ui-hover-card__trigger[^>]*data-neoverse-size-motion/);
});
