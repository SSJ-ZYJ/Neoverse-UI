import { afterAll, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  UiCard,
  UiEmptyState,
  UiNotice,
  UiSegmentedControl,
  UiSpinner,
  UiStepFlow,
  UiSurface,
  UiTag,
  UiTimeline,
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

sizeOwner('visible Surface', <UiSurface surface="auto">Visible</UiSurface>);
sizeOwner(
  'opted-in Surface',
  <UiSurface surface="none" data-neoverse-size-motion="">
    Opt-in
  </UiSurface>,
);
sizeOwner('EmptyState', <UiEmptyState title="Empty" variant="outlined" />);
sizeOwner('Notice', <UiNotice>Notice</UiNotice>);
sizeOwner('Tag', <UiTag interactive>Tag</UiTag>, { label: '.ui-tag__label' });
sizeOwner('Timeline', <UiTimeline items={[{ id: '1', title: 'Step' }]} />, {
  target: '.ui-timeline__content',
});
sizeOwner('Spinner', <UiSpinner label="Loading" />, { label: '.ui-spinner__label' });
sizeOwner('SegmentedControl', <UiSegmentedControl options={options} />, {
  target: '[role="radio"]',
  label: '.ui-segmented-control__label',
});
sizeOwner('StepFlow', <UiStepFlow items={[{ id: '1', title: 'Build', status: 'current' }]} />, {
  target: '.ui-step-flow__content',
});

for (const [name, view] of Object.entries({
  'plain Surface': <UiSurface>Plain</UiSurface>,
  'opted-out Surface': (
    <UiSurface surface="auto" data-neoverse-size-motion={undefined}>
      Off
    </UiSurface>
  ),
  'opted-out Card': <UiCard data-neoverse-size-motion={undefined}>Off</UiCard>,
})) {
  test(`${name} leaves its root out of size motion`, () => {
    expect(render(view).firstElementChild?.hasAttribute(marker)).toBe(false);
  });
}
