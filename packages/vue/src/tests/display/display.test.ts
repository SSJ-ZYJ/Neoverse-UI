import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import UiBadge from '../../components/display/UiBadge.vue';
import UiDisclosure from '../../components/display/UiDisclosure.vue';
import UiNotice from '../../components/display/UiNotice.vue';
import UiSkeleton from '../../components/display/UiSkeleton.vue';
import UiStatCard from '../../components/display/UiStatCard.vue';
import UiStatusIndicator from '../../components/display/UiStatusIndicator.vue';
import UiTable from '../../components/display/UiTable.vue';
import UiTimeline from '../../components/display/UiTimeline.vue';
import UiStepFlow from '../../components/navigation/UiStepFlow.vue';
import UiTooltipSurface from '../../components/overlays/UiTooltipSurface.vue';
import UiCard from '../../components/surfaces/UiCard.vue';
import UiSurface from '../../components/surfaces/UiSurface.vue';

describe('UiStatusIndicator', () => {
  it('keeps announcements caller-owned and suppresses pulse when loading', async () => {
    const passive = mount(UiStatusIndicator, {
      props: { status: 'success', pulse: true },
      slots: { default: 'Online' },
    });

    expect(passive.attributes('role')).toBeUndefined();
    expect(passive.text()).toBe('Online');
    expect(passive.get('.ui-status-indicator__dot').attributes('aria-hidden')).toBe('true');

    expect(passive.classes()).toContain('ui-status-indicator--pulse');
    await passive.setProps({ loading: true });
    expect(passive.classes()).not.toContain('ui-status-indicator--pulse');
    const live = mount(UiStatusIndicator, { attrs: { role: 'status' } });
    expect(live.attributes('role')).toBe('status');
  });
});

describe('display components', () => {
  it('composes consumer content with an automatic, bare or elevated card', () => {
    const card = mount(UiCard, {
      attrs: { class: 'consumer-card' },
      slots: { default: () => h(UiBadge, { variant: 'danger' }, () => 'Error') },
    });
    expect(card.classes()).toContain('consumer-card');
    expect(card.classes()).toContain('material-role-panel');
    expect(card.get('.ui-badge--danger').text()).toBe('Error');
    const bare = mount(UiCard, { props: { surface: 'none' } });
    expect(bare.classes().some((name) => name.startsWith('material-role-'))).toBe(false);
    const elevated = mount(UiCard, { props: { surface: 'elevated' } });
    expect(elevated.classes()).toContain('ui-surface-elevated');
    expect(elevated.classes()).not.toContain('material-glass-elevated');
  });

  it('forwards section semantics and applies the requested Glass nesting and overflow', () => {
    const surface = mount(UiSurface, {
      props: { as: 'section', surface: 'glass-elevated', contentOverflow: 'clip' },
      attrs: { 'aria-label': 'Shared surface' },
    });
    expect(surface.get('section').attributes()).toMatchObject({
      'aria-label': 'Shared surface',
      'data-neoverse-glass-nesting': 'local',
      'data-neoverse-surface-overflow': 'clip',
    });
    expect(surface.classes()).toContain('material-glass-elevated');
    const inherited = mount(UiSurface, {
      props: { surface: 'glass-subtle', glassNesting: 'inherit', contentOverflow: 'visible' },
    });
    expect(inherited.attributes('data-neoverse-glass-nesting')).toBe('inherit');
    expect(inherited.attributes('data-neoverse-surface-overflow')).toBe('visible');
    const inset = mount(UiSurface, { props: { surface: 'inset' } });
    expect(inset.classes()).toContain('ui-surface-inset');
  });

  it('keeps notice actions and tooltip semantics caller-owned', () => {
    const notice = mount(UiNotice, {
      props: { variant: 'warning' },
      slots: { default: 'Unavailable', action: '<button>Retry</button>' },
    });
    expect(notice.get('button').text()).toBe('Retry');
    const tooltip = mount(UiTooltipSurface, {
      attrs: { role: 'tooltip' },
      slots: { default: '12 contributions' },
    });
    expect(tooltip.get('[role="tooltip"]').text()).toBe('12 contributions');
    expect(tooltip.classes()).toContain('material-role-compact-overlay');
    expect(tooltip.attributes('data-neoverse-surface-hover')).toBe('static');
  });

  it('hides decorative skeletons and applies dimensions to shapes and lines', () => {
    const circle = mount(UiSkeleton, { props: { variant: 'circle' } });
    expect(circle.attributes('aria-hidden')).toBe('true');
    expect(circle.attributes('data-effect')).toBe('shimmer');
    const rect = mount(UiSkeleton, {
      props: { variant: 'rect', effect: 'none', width: '7rem', height: '2rem', radius: '1rem' },
    });
    expect(rect.attributes('data-effect')).toBe('none');
    const style = rect.attributes('style');
    expect(style).toContain('width: 7rem');
    expect(style).toContain('height: 2rem');
    expect(style).toContain('--ui-skeleton-radius: 1rem');
    const title = mount(UiSkeleton, { props: { variant: 'title', lines: 1, width: '60%' } });
    expect(title.get('.ui-skeleton').attributes('style')).toContain('width: 60%');
    const body = mount(UiSkeleton, { props: { effect: 'pulse', lines: 3 } });
    expect(body.findAll('.ui-skeleton-line')).toHaveLength(3);
  });
});

describe('UiTable', () => {
  it('keeps native table semantics when row treatments change', async () => {
    const wrapper = mount(UiTable, {
      attrs: { 'aria-label': 'Runtime support', class: 'consumer-table' },
      props: { caption: 'Supported runtimes' },
      slots: { default: '<tbody><tr><td>Windows</td></tr></tbody>' },
    });

    const table = wrapper.get('[data-ui-table-region] table');
    expect(table.attributes('aria-label')).toBe('Runtime support');
    expect(table.classes()).toContain('consumer-table');
    expect(table.classes()).toContain('ui-table--striped');
    expect(table.classes()).toContain('ui-table--hoverable');
    expect(table.get('caption').text()).toBe('Supported runtimes');
    await wrapper.setProps({ striped: false, hoverable: false });
    expect(table.classes()).not.toContain('ui-table--striped');
    expect(table.classes()).not.toContain('ui-table--hoverable');
    expect(table.get('tbody').text()).toContain('Windows');
  });

  it('a table can borrow a card without losing an edited cell or its scroll position', async () => {
    const wrapper = mount(UiTable, {
      slots: { default: '<tbody><tr><td><input></td></tr></tbody>' },
    });
    const port = wrapper.get('[data-ui-table-region]').element;
    port.scrollLeft = 28;
    await wrapper.get('input').setValue('Revised');
    for (const glassNesting of ['inherit', 'local'] as const) {
      await wrapper.setProps({ glassNesting });
      expect(wrapper.get('table').attributes('data-neoverse-glass-nesting')).toBe(glassNesting);
      expect(wrapper.get('input').element.value).toBe('Revised');
      expect(wrapper.get('[data-ui-table-region]').element.scrollLeft).toBe(28);
    }
  });

  it('keeps the same named headers and editable values when stacking is enabled', async () => {
    const wrapper = mount(UiTable, {
      slots: {
        default: `
          <thead><tr><th id="member" scope="col">Member</th></tr></thead>
          <tbody><tr><td headers="member" data-label="Member">
            <input aria-label="Edit member">
          </td></tr></tbody>`,
      },
    });
    await wrapper.get('input').setValue('Morgan');
    await wrapper.setProps({ stacked: true });
    const header = wrapper.get('th[scope="col"]');
    expect(wrapper.get('td').attributes('headers')).toBe(header.attributes('id'));
    expect(wrapper.get('input').element.value).toBe('Morgan');
    expect(wrapper.get('table').text()).toBe('Member');
    wrapper.unmount();
  });
});

describe('UiDisclosure', () => {
  it('uses native details and summary semantics and reports toggle state', async () => {
    const wrapper = mount(UiDisclosure, {
      attrs: { id: 'implementation-notes', class: 'consumer-disclosure' },
      props: { summary: 'Implementation notes' },
      slots: { default: '<p>Use semantic tokens.</p>' },
    });

    const details = wrapper.get('details');
    expect(details.attributes('id')).toBe('implementation-notes');
    expect(details.classes()).toContain('consumer-disclosure');
    expect(details.get('summary').text()).toBe('Implementation notes');
    expect(details.get('p').text()).toBe('Use semantic tokens.');

    details.element.open = true;
    await nextTick();
    expect(wrapper.emitted('toggle')?.at(-1)).toEqual([true]);
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([true]);
  });
});

describe('Presentation data', () => {
  it('keeps a zero metric and renders untrusted metric text without HTML', async () => {
    const payload = '<img src=x onerror=alert(1)>';
    const wrapper = mount(UiStatCard, {
      props: { label: payload, value: 0, unit: 'ms', footnote: payload },
    });
    expect(wrapper.get('dt').text()).toBe(payload);
    expect(wrapper.get('dd').text()).toBe('0ms');
    expect(wrapper.find('img').exists()).toBe(false);
    await wrapper.setProps({ value: payload });
    expect(wrapper.get('dd').text()).toBe(`${payload}ms`);
    expect(wrapper.find('img').exists()).toBe(false);
    wrapper.unmount();
  });

  it('updates timeline order and optional dates without interpreting titles as HTML', async () => {
    const payload = '<script>alert(1)</script>';
    const first = { id: 'first', title: payload, time: 'October', dateTime: '2026-10' };
    const second = { id: 'second', title: 'Release', description: 'Ready' };
    const wrapper = mount(UiTimeline, { props: { items: [first, second] } });
    expect(wrapper.get('time').attributes('datetime')).toBe('2026-10');
    expect(wrapper.get('.ui-timeline__node').attributes('aria-hidden')).toBe('true');
    expect(wrapper.find('script').exists()).toBe(false);
    await wrapper.setProps({
      items: [second, { id: first.id, title: first.title }],
    });
    expect(wrapper.findAll('li').map((item) => item.get('p').text())).toEqual(['Release', payload]);
    expect(wrapper.find('time').exists()).toBe(false);
    wrapper.unmount();
  });

  it('moves current-step semantics when consumer state advances or resets', async () => {
    const wrapper = mount(UiStepFlow, {
      props: {
        items: [
          { id: 'plan', title: 'Plan', status: 'current' },
          { id: 'ship', title: '<img src=x>', status: 'pending' },
        ],
      },
    });
    expect(wrapper.get('[aria-current="step"]').text()).toContain('Plan');
    expect(wrapper.find('img').exists()).toBe(false);
    await wrapper.setProps({
      items: [
        { id: 'plan', title: 'Plan', status: 'complete', statusLabel: '已完成' },
        { id: 'ship', title: 'Ship', status: 'current', statusLabel: '当前步骤' },
      ],
    });
    expect(wrapper.get('[aria-current="step"]').text()).toContain('Ship');
    expect(wrapper.findAll('[aria-current="step"]')).toHaveLength(1);
    expect(wrapper.get('[aria-current="step"] .ui-badge--info').text()).toBe('当前步骤');
    expect(wrapper.get('.ui-step-flow__item--complete').text()).toContain('已完成');
    await wrapper.setProps({
      items: [
        { id: 'plan', title: 'Plan' },
        { id: 'ship', title: 'Ship' },
      ],
    });
    expect(wrapper.find('[aria-current]').exists()).toBe(false);
    expect(wrapper.findAll('.ui-step-flow__marker').map((marker) => marker.text())).toEqual([
      '1',
      '2',
    ]);
    expect(wrapper.find('.ui-step-flow__status').exists()).toBe(false);
    wrapper.unmount();
  });
});
