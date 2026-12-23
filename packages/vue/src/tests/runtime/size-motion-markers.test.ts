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

  it('emits markers across composite surfaces, display, feedback, forms, navigation, and overlay triggers', () => {
    expect(
      mountTracked(UiStatCard, { props: { label: 'Stars', value: 42 } }).attributes(
        'data-neoverse-size-motion',
      ),
    ).toBe('');
    expect(
      mountTracked(UiEmptyState, {
        props: { title: 'Empty', variant: 'outlined' },
      }).attributes('data-neoverse-size-motion'),
    ).toBe('');
    expect(
      mountTracked(UiScrollArea, {
        props: { ariaLabel: 'Notes' },
        slots: { default: 'Hi' },
      }).attributes('data-neoverse-size-motion'),
    ).toBe('');
    expect(
      mountTracked(UiNotice, { slots: { default: 'Notice' } }).attributes(
        'data-neoverse-size-motion',
      ),
    ).toBe('');

    const tag = mountTracked(UiTag, { props: { interactive: true }, slots: { default: 'Tag' } });
    expect(tag.attributes('data-neoverse-size-motion')).toBe('');
    expect(tag.get('.ui-tag__label').attributes('data-neoverse-size-motion-label')).toBe('');

    const table = mountTracked(UiTable, {
      slots: { default: '<tbody><tr><td>A</td></tr></tbody>' },
    });
    expect(table.attributes('data-neoverse-size-motion')).toBe('');

    const dataTable = mountTracked(UiDataTable, {
      props: {
        columns: [{ key: 'name', header: 'Name' }],
        rows: [{ id: '1', name: 'A' }],
        rowKey: 'id',
      },
    });
    expect(dataTable.attributes('data-neoverse-size-motion')).toBe('');

    const timeline = mountTracked(UiTimeline, {
      props: { items: [{ id: '1', title: 'Step' }] },
    });
    expect(timeline.attributes('data-neoverse-size-motion')).toBe('');
    expect(timeline.get('.ui-timeline__content').attributes('data-neoverse-size-motion')).toBe('');

    expect(
      mountTracked(UiProgress, { props: { value: 50 } }).attributes('data-neoverse-size-motion'),
    ).toBe('');

    const spinner = mountTracked(UiSpinner, { props: { label: 'Loading...' } });
    expect(spinner.attributes('data-neoverse-size-motion')).toBe('');
    expect(spinner.get('.ui-spinner__label').attributes('data-neoverse-size-motion-label')).toBe(
      '',
    );

    const segmented = mountTracked(UiSegmentedControl, {
      props: {
        options: [
          { value: 'solid', label: 'Solid' },
          { value: 'frosted', label: 'Frosted' },
        ],
      },
    });
    expect(segmented.attributes('data-neoverse-size-motion')).toBe('');
    expect(
      segmented.get('.ui-segmented-control__option').attributes('data-neoverse-size-motion'),
    ).toBe('');
    expect(
      segmented.get('.ui-segmented-control__label').attributes('data-neoverse-size-motion-label'),
    ).toBe('');

    expect(mountTracked(UiDivider).attributes('data-neoverse-size-motion')).toBe('');
    expect(
      mountTracked(UiInputGroup, { slots: { default: '<input />' } }).attributes(
        'data-neoverse-size-motion',
      ),
    ).toBe('');
    expect(mountTracked(UiSearchBox).attributes('data-neoverse-size-motion')).toBe('');
    expect(
      mountTracked(UiBreadcrumb, { props: { items: [{ label: 'Home', href: '/' }] } }).attributes(
        'data-neoverse-size-motion',
      ),
    ).toBe('');

    const stepFlow = mountTracked(UiStepFlow, {
      props: { items: [{ id: '1', title: 'Build', status: 'current' }] },
    });
    expect(stepFlow.attributes('data-neoverse-size-motion')).toBe('');
    expect(stepFlow.get('.ui-step-flow__content').attributes('data-neoverse-size-motion')).toBe('');

    expect(
      mountTracked(UiTableOfContents, {
        props: { ariaLabel: 'TOC', items: [{ id: 'intro', label: 'Intro' }] },
      }).attributes('data-neoverse-size-motion'),
    ).toBe('');
    expect(
      mountTracked(UiTooltipSurface, { slots: { default: 'Hint' } }).attributes(
        'data-neoverse-size-motion',
      ),
    ).toBe('');
    expect(
      mountTracked(UiPopover, {
        props: { ariaLabel: 'Details' },
        slots: { trigger: 'Open', default: 'Body' },
      })
        .get('.ui-popover__trigger')
        .attributes('data-neoverse-size-motion'),
    ).toBe('');
    expect(
      mountTracked(UiDropdownMenu, {
        props: { ariaLabel: 'Menu', items: [{ id: 'a', label: 'A' }] },
        slots: { trigger: 'Menu' },
      })
        .get('.ui-dropdown-menu__trigger')
        .attributes('data-neoverse-size-motion'),
    ).toBe('');
    expect(
      mountTracked(UiHoverCard, {
        props: { ariaLabel: 'Preview' },
        slots: { trigger: 'Preview', default: 'Body' },
      })
        .get('.ui-hover-card__trigger')
        .attributes('data-neoverse-size-motion'),
    ).toBe('');
  });
});
