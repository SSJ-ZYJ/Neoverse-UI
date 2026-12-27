import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import UiDistribution from '../../components/display/UiDistribution.vue';

it('readers see tiny shares and zero counts in source order as the distribution changes', async () => {
  const empty = { id: 'empty', label: 'Empty', value: 0 };
  const rare = { id: 'rare', label: 'Rare', value: 1, tone: 'warning' } as const;
  const common = { id: 'common', label: 'Common', value: 10000 };
  const wrapper = mount(UiDistribution, {
    props: { label: 'Total', items: [common, empty, rare] },
    attrs: { 'aria-label': 'Frequency' },
  });
  expect(wrapper.get('dl').attributes('aria-label')).toBe('Frequency');
  expect(wrapper.findAll('dt').map((term) => term.text())).toEqual([
    'Total',
    'Common',
    'Empty',
    'Rare',
  ]);
  expect(wrapper.findAll('dd').map((count) => count.text())).toEqual(['10001', '10000', '0', '1']);
  const segment = wrapper.get('svg[aria-hidden="true"] circle[data-tone="warning"]');
  expect(segment.attributes('pathLength')).toBe('10001');
  expect(segment.attributes('stroke-dasharray')).toBe('1 10001');
  expect(segment.attributes('stroke-dashoffset')).toBe('-10000');

  await wrapper.setProps({ items: [rare, common] });
  expect(wrapper.get('circle').attributes('stroke-dasharray')).toBe('1 10001');
  expect(wrapper.get('circle').attributes('stroke-dashoffset')).toBe('0');
  await wrapper.setProps({ items: [empty] });
  expect(wrapper.findAll('dd').map((count) => count.text())).toEqual(['0', '0']);
  expect(wrapper.findAll('circle')).toHaveLength(1);
  expect(wrapper.get('circle').attributes('stroke-dasharray')).toBeUndefined();
  wrapper.unmount();
});

it('readers compare overlapping counts against the updated maximum without a false total', async () => {
  const first = { id: 'first', label: 'First', value: 3 };
  const second = { id: 'second', label: 'Second', value: 6 };
  const wrapper = mount(UiDistribution, {
    props: { label: 'Interests', items: [first, second], variant: 'bars' },
  });
  expect(wrapper.get('dl').attributes('aria-label')).toBe('Interests');
  expect(wrapper.findAll('dd').map((count) => count.text())).toEqual(['3', '6']);
  const bar = wrapper.get('[role="progressbar"][aria-hidden="true"]');
  expect(bar.attributes('aria-valuenow')).toBe('3');
  expect(bar.attributes('aria-valuemax')).toBe('6');
  await wrapper.setProps({ items: [first, { ...second, value: 0 }] });
  expect(bar.attributes('aria-valuemax')).toBe('3');
  await wrapper.setProps({ variant: 'ring' });
  expect(wrapper.find('[role="progressbar"]').exists()).toBe(false);
  expect(wrapper.get('dd').text()).toBe('3');
  wrapper.unmount();
});
