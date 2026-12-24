import { type ComponentMountingOptions, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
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

const mounted: Array<{ unmount: () => void }> = [];

function mountTracked<T>(component: T, options?: ComponentMountingOptions<T>) {
  const wrapper = mount(component, options);
  mounted.push(wrapper);
  return wrapper;
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

describe('size-motion markers (Vue)', () => {
  it('emits opt-outable markers on cards and visible surfaces while omitting layout-only surface="none"', () => {
    const card = mountTracked(UiCard, { slots: { default: 'Card' } });
    expect(card.attributes('data-neoverse-size-motion')).toBe('');

    const optedOutCard = mountTracked(UiCard, {
      props: { 'data-neoverse-size-motion': undefined } as Record<string, unknown>,
      attrs: { 'data-neoverse-size-motion': undefined },
      slots: { default: 'Card' },
    });
    expect(optedOutCard.attributes('data-neoverse-size-motion')).toBeUndefined();

    const defaultSurface = mountTracked(UiSurface, { slots: { default: 'Plain' } });
    expect(defaultSurface.attributes('data-neoverse-size-motion')).toBeUndefined();

    const visibleSurface = mountTracked(UiSurface, {
      props: { surface: 'auto' },
      slots: { default: 'Visible' },
    });
    expect(visibleSurface.attributes('data-neoverse-size-motion')).toBe('');

    const explicitOptIn = mountTracked(UiSurface, {
      props: { surface: 'none' },
      attrs: { 'data-neoverse-size-motion': '' },
      slots: { default: 'Opt-in' },
    });
    expect(explicitOptIn.attributes('data-neoverse-size-motion')).toBe('');

    const optedOutSurface = mountTracked(UiSurface, {
      props: { surface: 'auto' },
      attrs: { 'data-neoverse-size-motion': undefined },
      slots: { default: 'Opt-out' },
    });
    expect(optedOutSurface.attributes('data-neoverse-size-motion')).toBeUndefined();
  });

  it('keeps UiTerminalSurface opted out of root UiSurface size motion', () => {
    const terminal = mountTracked(UiTerminalSurface, {
      props: { title: 'Shell' },
      slots: { default: 'ready' },
    });
    expect(terminal.attributes('data-neoverse-size-motion')).toBeUndefined();
  });

  const marker = 'data-neoverse-size-motion';
  const options = [
    { value: 'solid', label: 'Solid' },
    { value: 'frosted', label: 'Frosted' },
  ];
  for (const [name, render, target, label] of [
    ['StatCard', () => mountTracked(UiStatCard, { props: { label: 'Stars', value: 42 } })],
    [
      'EmptyState',
      () => mountTracked(UiEmptyState, { props: { title: 'Empty', variant: 'outlined' } }),
    ],
    [
      'ScrollArea',
      () => mountTracked(UiScrollArea, { props: { ariaLabel: 'Notes' }, slots: { default: 'Hi' } }),
    ],
    ['Notice', () => mountTracked(UiNotice, { slots: { default: 'Notice' } })],
    [
      'Tag',
      () => mountTracked(UiTag, { props: { interactive: true }, slots: { default: 'Tag' } }),
      '',
      '.ui-tag__label',
    ],
    [
      'Table',
      () => mountTracked(UiTable, { slots: { default: '<tbody><tr><td>A</td></tr></tbody>' } }),
    ],
    [
      'DataTable',
      () =>
        mountTracked(UiDataTable, {
          props: {
            columns: [{ key: 'name', header: 'Name' }],
            rows: [{ id: '1', name: 'A' }],
            rowKey: 'id',
          },
        }),
    ],
    [
      'Timeline',
      () => mountTracked(UiTimeline, { props: { items: [{ id: '1', title: 'Step' }] } }),
      '.ui-timeline__content',
    ],
    ['Progress', () => mountTracked(UiProgress, { props: { value: 50 } })],
    [
      'Spinner',
      () => mountTracked(UiSpinner, { props: { label: 'Loading' } }),
      '',
      '.ui-spinner__label',
    ],
    [
      'SegmentedControl',
      () => mountTracked(UiSegmentedControl, { props: { options } }),
      '[role="radio"]',
      '.ui-segmented-control__label',
    ],
    ['Divider', () => mountTracked(UiDivider)],
    ['InputGroup', () => mountTracked(UiInputGroup, { slots: { default: '<input />' } })],
    ['SearchBox', () => mountTracked(UiSearchBox)],
    [
      'Breadcrumb',
      () => mountTracked(UiBreadcrumb, { props: { items: [{ label: 'Home', href: '/' }] } }),
    ],
    [
      'StepFlow',
      () =>
        mountTracked(UiStepFlow, {
          props: { items: [{ id: '1', title: 'Build', status: 'current' }] },
        }),
      '.ui-step-flow__content',
    ],
    [
      'TableOfContents',
      () =>
        mountTracked(UiTableOfContents, {
          props: { ariaLabel: 'TOC', items: [{ id: 'intro', label: 'Intro' }] },
        }),
    ],
    ['TooltipSurface', () => mountTracked(UiTooltipSurface, { slots: { default: 'Hint' } })],
  ] as const) {
    it(`${name} marks its mounted size owners`, () => {
      const root = render().element;
      expect(root.hasAttribute(marker)).toBe(true);
      for (const [selector, attribute] of [
        [target, marker],
        [label, `${marker}-label`],
      ] as const) {
        if (!selector) continue;
        const elements = root.querySelectorAll(selector);
        expect(elements.length).toBeGreaterThan(0);
        for (const element of elements) expect(element.hasAttribute(attribute)).toBe(true);
      }
    });
  }

  for (const [selector, render] of [
    [
      '.ui-popover__trigger',
      () =>
        mountTracked(UiPopover, {
          props: { ariaLabel: 'Details' },
          slots: { trigger: 'Open', default: 'Body' },
        }),
    ],
    [
      '.ui-dropdown-menu__trigger',
      () =>
        mountTracked(UiDropdownMenu, {
          props: { ariaLabel: 'Menu', items: [{ id: 'a', label: 'A' }] },
          slots: { trigger: 'Menu' },
        }),
    ],
    [
      '.ui-hover-card__trigger',
      () =>
        mountTracked(UiHoverCard, {
          props: { ariaLabel: 'Preview' },
          slots: { trigger: 'Preview', default: 'Body' },
        }),
    ],
  ] as const) {
    it(`${selector} participates in size motion`, () => {
      expect(render().get(selector).attributes(marker)).toBe('');
    });
  }
});
