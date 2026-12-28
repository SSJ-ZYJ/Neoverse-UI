import { afterAll, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactNode } from 'react';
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

const browser = new Window();
afterAll(() => browser.happyDOM.close());

const marker = 'data-neoverse-size-motion';
const options = [
  { value: 'solid', label: 'Solid' },
  { value: 'frosted', label: 'Frosted' },
];

function render(view: ReactNode) {
  const host = browser.document.createElement('div');
  host.innerHTML = renderToStaticMarkup(view);
  return host;
}

function sizeOwner(
  name: string,
  view: ReactNode,
  { target, label }: { target?: string; label?: string } = {},
) {
  test(`${name} marks its server-rendered size owners`, () => {
    const host = render(view);
    expect(host.firstElementChild?.hasAttribute(marker)).toBe(true);
    for (const [selector, attribute] of [
      [target, marker],
      [label, `${marker}-label`],
    ] as const) {
      if (!selector) continue;
      const elements = host.querySelectorAll(selector);
      expect(elements.length).toBeGreaterThan(0);
      for (const element of elements) expect(element.hasAttribute(attribute)).toBe(true);
    }
  });
}

sizeOwner('Card', <UiCard>Card</UiCard>);
sizeOwner('visible Surface', <UiSurface surface="auto">Visible</UiSurface>);
sizeOwner(
  'opted-in Surface',
  <UiSurface surface="none" data-neoverse-size-motion="">
    Opt-in
  </UiSurface>,
);
sizeOwner('StatCard', <UiStatCard label="Stars" value={42} />);
sizeOwner('EmptyState', <UiEmptyState title="Empty" variant="outlined" />);
sizeOwner('ScrollArea', <UiScrollArea ariaLabel="Notes">Hi</UiScrollArea>);
sizeOwner('Notice', <UiNotice>Notice</UiNotice>);
sizeOwner('Tag', <UiTag interactive>Tag</UiTag>, { label: '.ui-tag__label' });
sizeOwner(
  'Table',
  <UiTable>
    <tbody>
      <tr>
        <td>A</td>
      </tr>
    </tbody>
  </UiTable>,
);
sizeOwner(
  'DataTable',
  <UiDataTable
    columns={[{ key: 'name', header: 'Name' }]}
    rows={[{ id: '1', name: 'A' }]}
    rowKey="id"
  />,
);
sizeOwner('Timeline', <UiTimeline items={[{ id: '1', title: 'Step' }]} />, {
  target: '.ui-timeline__content',
});
sizeOwner('Progress', <UiProgress value={50} />);
sizeOwner('Spinner', <UiSpinner label="Loading" />, { label: '.ui-spinner__label' });
sizeOwner('SegmentedControl', <UiSegmentedControl options={options} />, {
  target: '[role="radio"]',
  label: '.ui-segmented-control__label',
});
sizeOwner('Divider', <UiDivider />);
sizeOwner(
  'InputGroup',
  <UiInputGroup ariaLabel="Group">
    <input />
  </UiInputGroup>,
);
sizeOwner('SearchBox', <UiSearchBox />);
sizeOwner('Breadcrumb', <UiBreadcrumb items={[{ label: 'Home', href: '/' }]} />);
sizeOwner('StepFlow', <UiStepFlow items={[{ id: '1', title: 'Build', status: 'current' }]} />, {
  target: '.ui-step-flow__content',
});
sizeOwner(
  'TableOfContents',
  <UiTableOfContents ariaLabel="TOC" items={[{ id: 'intro', label: 'Intro' }]} />,
);
sizeOwner('TooltipSurface', <UiTooltipSurface>Hint</UiTooltipSurface>);

for (const [name, view] of Object.entries({
  'plain Surface': <UiSurface>Plain</UiSurface>,
  'opted-out Surface': (
    <UiSurface surface="auto" data-neoverse-size-motion={undefined}>
      Off
    </UiSurface>
  ),
  'opted-out Card': <UiCard data-neoverse-size-motion={undefined}>Off</UiCard>,
  TerminalSurface: <UiTerminalSurface title="Shell">ready</UiTerminalSurface>,
})) {
  test(`${name} leaves its root out of size motion`, () => {
    expect(render(view).firstElementChild?.hasAttribute(marker)).toBe(false);
  });
}

for (const [trigger, view] of Object.entries({
  '.ui-popover__trigger': (
    <UiPopover ariaLabel="Details" trigger="Open">
      Body
    </UiPopover>
  ),
  '.ui-dropdown-menu__trigger': (
    <UiDropdownMenu ariaLabel="Menu" trigger="Menu" items={[{ id: 'a', label: 'A' }]} />
  ),
  '.ui-hover-card__trigger': (
    <UiHoverCard ariaLabel="Preview" trigger="Preview">
      Body
    </UiHoverCard>
  ),
})) {
  test(`${trigger} participates in size motion before hydration`, () => {
    expect(render(view).querySelector(trigger)?.hasAttribute(marker)).toBe(true);
  });
}
