import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import UiDataTable from '../components/display/UiDataTable.vue';
import UiDatePicker from '../components/forms/UiDatePicker.vue';
import UiTimePicker from '../components/forms/UiTimePicker.vue';
import UiSidebar from '../components/navigation/UiSidebar.vue';
import UiScrollArea from '../components/surfaces/UiScrollArea.vue';
import type { DatePickerProps } from '../types/forms';

const rows = [
  { id: 'a', name: 'Alpha', score: 3 },
  { id: 'b', name: 'Beta', score: 1 },
  { id: 'c', name: 'Gamma', score: 2 },
];
const columns = [
  { key: 'name', header: 'Name', sortable: true },
  { key: 'score', header: 'Score', sortable: true, align: 'end' as const },
];

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('layout shells', () => {
  it('UiSidebar toggles its collapsed state and reports it', async () => {
    const wrapper = mount(UiSidebar, {
      props: { ariaLabel: 'Workspace' },
      slots: {
        header: '<strong>N</strong>',
        default: '<a href="#" class="ui-navigation-item ui-navigation-item--active">Home</a>',
        footer: 'Account',
      },
    });
    expect(wrapper.element.tagName).toBe('ASIDE');
    expect(wrapper.attributes('aria-label')).toBe('Workspace');
    expect(wrapper.find('.ui-navigation-selection').exists()).toBe(true);
    const toggle = wrapper.get('.ui-sidebar__toggle');
    expect(toggle.attributes('aria-expanded')).toBe('true');
    await toggle.trigger('click');
    expect(wrapper.attributes('data-collapsed')).toBeDefined();
    expect(toggle.attributes('aria-expanded')).toBe('false');
    expect(wrapper.emitted('update:collapsed')).toEqual([[true]]);

    const plain = mount(UiSidebar, {
      props: { navigationIndicator: false },
      slots: { default: '<a href="#">Home</a>' },
    });
    expect(plain.find('.ui-navigation-selection').exists()).toBe(false);
  });

  it('UiScrollArea exposes a labelled region and scroll shadows', () => {
    const wrapper = mount(UiScrollArea, {
      props: { maxHeight: '12rem', ariaLabel: 'Release notes' },
      slots: { header: 'Changelog', default: '<p>Long content</p>' },
    });
    const viewport = wrapper.get('.ui-scroll-area__viewport');
    expect(viewport.element.tagName).toBe('SECTION');
    expect(viewport.attributes('tabindex')).toBe('0');
    expect(viewport.attributes('aria-label')).toBe('Release notes');
    expect(viewport.attributes('aria-labelledby')).toBeUndefined();
    expect(wrapper.attributes('style')).toContain('max-block-size: 12rem');
    expect(wrapper.get('.ui-scroll-area__header').text()).toBe('Changelog');
    expect(wrapper.findAll('.ui-scroll-area__shadow')).toHaveLength(4);
  });

  it('changes local scroll axes without replacing the viewport', async () => {
    const wrapper = mount(UiScrollArea);
    const viewport = wrapper.get('section').element;
    const axes = () =>
      wrapper
        .findAll('.ui-scroll-area__port > [data-scrollbar-scope="container"]')
        .map((rail) => rail.attributes('data-orientation'))
        .sort();
    expect(axes()).toEqual(['vertical']);
    await wrapper.setProps({ orientation: 'both' });
    expect(axes()).toEqual(['horizontal', 'vertical']);
    await wrapper.setProps({ orientation: 'horizontal' });
    expect(axes()).toEqual(['horizontal']);
    expect(wrapper.get('section').element).toBe(viewport);
    wrapper.unmount();
  });

  it('names an unlabelled ScrollArea from its header or the generic fallback', () => {
    const titled = mount(UiScrollArea, { slots: { header: 'Changelog' } });
    const id = titled.get('section').attributes('aria-labelledby');
    expect(id).toBeTruthy();
    expect(titled.get('.ui-scroll-area__header').attributes('id')).toBe(id);

    const plain = mount(UiScrollArea, { props: { ariaLabel: '  ' } });
    expect(plain.get('section').attributes('aria-label')).toBe('Scroll area');
    expect(plain.get('section').attributes('aria-labelledby')).toBeUndefined();
  });
});

describe('data table', () => {
  it('UiDataTable sorts, paginates, and selects visible rows', async () => {
    const wrapper = mount(UiDataTable, {
      props: { rows, columns, rowKey: 'id', pageSize: 2, selectable: true, ariaLabel: 'Scores' },
    });
    expect(wrapper.get('.ui-data-table__page-info').text()).toBe('Page 1 / 2');
    await wrapper.setProps({
      formatPageLabel: (page, total) => `${total} 中の ${page} ページ目`,
      formatSelectRowLabel: (row, rowNumber) => `${row.name} (${rowNumber}) を選択`,
    });
    expect(wrapper.findAll('tbody tr')).toHaveLength(2);
    expect(wrapper.text()).toContain('Alpha');

    const sortButtons = wrapper.findAll('.ui-data-table__sort');
    await sortButtons[1]?.trigger('click');
    expect(wrapper.findAll('tbody tr')[0]?.text()).toContain('Beta');
    expect(wrapper.findAll('tbody tr')[1]?.text()).toContain('Gamma');
    expect(wrapper.findAll('th')[2]?.attributes('aria-sort')).toBe('ascending');

    const next = wrapper.get('[aria-label="Next page"]');
    await next.trigger('click');
    expect(wrapper.emitted('update:page')?.at(-1)).toEqual([2]);
    expect(wrapper.get('.ui-data-table__page-info').text()).toBe('2 中の 2 ページ目');
    expect(wrapper.get('tbody input[type="checkbox"]').attributes('aria-label')).toBe(
      'Alpha (1) を選択',
    );
    expect(wrapper.findAll('tbody tr')[0]?.text()).toContain('Alpha');

    const selectAll = wrapper.get('.ui-data-table__selection input[type="checkbox"]');
    await selectAll.setValue(true);
    expect(wrapper.emitted('update:selectedKeys')?.at(-1)?.[0]).toEqual(['a']);
  });

  it('UiDataTable shows the empty state and hides pagination when unnecessary', () => {
    const wrapper = mount(UiDataTable, {
      props: { rows: [], columns, rowKey: 'id', emptyLabel: 'Nothing here' },
    });
    expect(wrapper.get('.ui-data-table__empty').text()).toBe('Nothing here');
    expect(wrapper.find('.ui-data-table__footer').exists()).toBe(false);
  });
});

describe('time picker', () => {
  it('accepts the first key as soon as a previously hidden wheel has a layout', async () => {
    const wrapper = mount(UiTimePicker, { props: { modelValue: '09:35' } });
    await wrapper.get('button').trigger('click');
    const hours = wrapper.get('[role="listbox"]');
    Object.defineProperties(hours.element, {
      clientHeight: { value: 180 },
      scrollHeight: { value: 180 + (3 * 24 - 1) * 36 },
    });
    await hours.trigger('keydown', { key: 'ArrowDown' });
    expect(hours.get('[aria-selected="true"]').text()).toBe('10');
    wrapper.unmount();
  });
  it('emits normalized text and locks the trigger for read-only and disabled fields', async () => {
    const wrapper = mount(UiTimePicker, {
      props: { modelValue: '', ariaLabel: 'Start', adjustLabel: 'Adjust start' },
    });
    const input = wrapper.get('input');
    await input.setValue('0859');
    expect(wrapper.emitted('update:modelValue')).toEqual([['08:59']]);
    await wrapper.setProps({ readonly: true });
    expect(input.element.readOnly).toBe(true);
    expect(wrapper.get('button').element.disabled).toBe(true);
    await wrapper.setProps({ readonly: false, disabled: true });
    expect(input.element.disabled).toBe(true);
    expect(wrapper.get('button').element.disabled).toBe(true);
    wrapper.unmount();
  });
});

describe('date picker', () => {
  it('keeps a read-only date linked to its field without opening the calendar', async () => {
    const wrapper = mount(UiDatePicker, {
      props: { id: 'arrival', name: 'arrival', readonly: true },
      attrs: {
        'aria-describedby': 'help warning',
        'data-neoverse-material': 'glass',
        'data-neoverse-glass-edge-pass': 'css',
      },
      global: { stubs: { teleport: true } },
    });
    const trigger = wrapper.get('button#arrival');
    expect(trigger.element.closest('[data-neoverse-material="glass"]')).toBe(wrapper.element);
    expect(trigger.element.closest('[data-neoverse-glass-edge-pass="css"]')).toBe(wrapper.element);
    expect(wrapper.findAll('#arrival')).toHaveLength(1);
    expect(trigger.attributes('aria-describedby')).toBe('help warning');
    expect(trigger.attributes('aria-controls')).toBe(
      wrapper.get('[role="dialog"]').attributes('id'),
    );
    await trigger.trigger('click');
    await trigger.trigger('keydown', { key: 'ArrowDown' });
    expect(trigger.attributes('aria-expanded')).toBe('false');
    await wrapper.setProps({ id: 'departure', readonly: false });
    expect(trigger.attributes('id')).toBe('departure');
    await trigger.trigger('keydown', { key: 'ArrowDown' });
    expect(trigger.attributes('aria-expanded')).toBe('true');
    wrapper.unmount();
  });

  async function openCalendar(props: DatePickerProps = {}) {
    const wrapper = mount(UiDatePicker, {
      props: { modelValue: '2026-11-15', ariaLabel: 'Start date', locale: 'en-US', ...props },
      global: { stubs: { teleport: true } },
    });
    await wrapper.get('.ui-date-picker__field').trigger('click');
    return wrapper;
  }

  it('UiDatePicker opens a calendar and commits a selected day', async () => {
    const wrapper = await openCalendar();
    const field = wrapper.get('.ui-date-picker__field');
    expect(field.text()).toContain('Nov 15, 2026');
    expect(field.attributes('aria-expanded')).toBe('true');
    expect(wrapper.findAll('.ui-date-picker__day')).toHaveLength(42);

    const day = wrapper.findAll('.ui-date-picker__day').find((button) => button.text() === '20');
    expect(day).toBeDefined();
    await day?.trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2026-11-20']);
    expect(field.attributes('aria-expanded')).toBe('false');
    wrapper.unmount();
  });

  it.each([
    { locale: 'en-US', heading: 'Sun', home: '15', end: '21' },
    { locale: 'en-US', firstDayOfWeek: 6 as const, heading: 'Sat', home: '14', end: '20' },
    { locale: 'en-GB', firstDayOfWeek: 0 as const, heading: 'Sun', home: '15', end: '21' },
  ])(
    '$locale week starting $heading supports Home and End',
    async ({ heading, home, end, ...props }) => {
      const wrapper = await openCalendar({ ...props, modelValue: '2026-11-18' });
      try {
        expect(wrapper.get('th').text()).toBe(heading);
        const activeDay = () => wrapper.get('tbody button[tabindex="0"]');
        await activeDay().trigger('keydown', { key: 'Home' });
        expect(activeDay().text()).toBe(home);
        await activeDay().trigger('keydown', { key: 'End' });
        expect(activeDay().text()).toBe(end);
        await activeDay().trigger('keydown', { key: 'Enter' });
        expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([`2026-11-${end}`]);
      } finally {
        wrapper.unmount();
      }
    },
  );

  it('UiDatePicker keeps the day when paging months with PageUp and PageDown', async () => {
    const wrapper = await openCalendar({ modelValue: '2026-11-15' });
    try {
      const activeDay = () => wrapper.get('tbody button[tabindex="0"]');
      await activeDay().trigger('keydown', { key: 'PageDown' });
      expect(wrapper.get('[aria-label="Month"]').text()).toBe('December');
      expect(activeDay().text()).toBe('15');
      expect(activeDay().attributes('id')).toContain('day-2026-12-15');
      await activeDay().trigger('keydown', { key: 'PageUp' });
      expect(wrapper.get('[aria-label="Month"]').text()).toBe('November');
      expect(activeDay().text()).toBe('15');
      expect(activeDay().attributes('id')).toContain('day-2026-11-15');
    } finally {
      wrapper.unmount();
    }
  });

  it('UiDatePicker disables out-of-range days and clears the value', async () => {
    const wrapper = await openCalendar({ min: '2026-11-10' });
    const days = wrapper.findAll('.ui-date-picker__day');
    const early = days.find(
      (button) => button.text() === '5' && button.attributes('data-outside') === undefined,
    );
    expect(early?.attributes('disabled')).toBeDefined();

    await wrapper.get('.ui-date-picker__action--muted').trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null]);
    wrapper.unmount();
  });

  it('UiDatePicker moves between months with the calendar controls', async () => {
    const wrapper = await openCalendar();
    expect(wrapper.get('[aria-label="Month"]').text()).toBe('November');
    await wrapper.get('[aria-label="Next month"]').trigger('click');
    expect(wrapper.get('[aria-label="Month"]').text()).toBe('December');
    wrapper.unmount();
  });
});
