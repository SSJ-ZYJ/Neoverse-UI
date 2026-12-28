import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import UiCombobox from '../components/forms/UiCombobox.vue';
import UiMultiSelect from '../components/forms/UiMultiSelect.vue';
import UiCommand from '../components/overlays/UiCommand.vue';

const options = [
  { value: 'design', label: 'Design', description: 'Visual systems' },
  { value: 'motion', label: 'Motion', description: 'Timing and easing', keywords: ['animation'] },
  { value: 'code', label: 'Code', description: 'Implementation' },
];

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

it('selection fields and toggles inherit again after a material override', async () => {
  const material = ref<string | undefined>('solid');
  const wrapper = mount({
    render() {
      const attrs = {
        options,
        'aria-describedby': 'hint',
        'data-neoverse-material': material.value,
      };
      return h('div', { 'data-neoverse-material': 'glass' }, [
        h(UiCombobox, { ...attrs, name: 'single', modelValue: 'design' }),
        h(UiMultiSelect, {
          ...attrs,
          name: 'multiple',
          modelValue: ['design'],
          'data-neoverse-glass-edge-pass': 'css',
        }),
      ]);
    },
  });

  for (const value of ['solid', 'frosted', undefined]) {
    material.value = value;
    await nextTick();
    for (const [selector, name] of [
      ['.ui-combobox', 'single'],
      ['.ui-multiselect', 'multiple'],
    ] as const) {
      const shell = wrapper.get(selector);
      const scope = value ? shell.element : wrapper.element;
      const input = shell.get('input[role="combobox"]');
      const toggle = shell.get('.ui-combobox__toggle');
      expect(shell.attributes('data-neoverse-material')).toBe(value);
      expect(input.element.closest('[data-neoverse-material]')).toBe(scope);
      expect(toggle.element.closest('[data-neoverse-material]')).toBe(scope);
      if (name === 'multiple') {
        expect(toggle.element.closest('[data-neoverse-glass-edge-pass="css"]')).toBe(shell.element);
      }
      expect(input.attributes('aria-describedby')).toBe('hint');
      expect(shell.get(`input[type="hidden"][name="${name}"]`).attributes('value')).toBe('design');
    }
  }
  wrapper.unmount();
});

describe('combobox selection', () => {
  it('UiCombobox filters options and commits the active result', async () => {
    const wrapper = mount(UiCombobox, {
      props: { options, modelValue: 'design', ariaLabel: 'Discipline' },
      global: { stubs: { teleport: true } },
    });
    const input = wrapper.get('input[role="combobox"]');
    expect((input.element as HTMLInputElement).value).toBe('Design');
    expect(wrapper.get('.ui-combobox__popover').attributes('role')).toBe('listbox');

    await input.trigger('focus');
    await input.setValue('  TIMING and  ');
    expect(wrapper.findAll('[role="option"]').map((option) => option.text())).toEqual([
      expect.stringContaining('Timing and easing'),
    ]);
    await input.setValue('  ANIMATION  ');
    expect(wrapper.findAll('.ui-combobox__option')).toHaveLength(1);
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('update:modelValue')).toEqual([['motion']]);
    expect(wrapper.emitted('change')).toEqual([['motion']]);
  });

  it('UiCombobox supports a custom value and Escape dismissal', async () => {
    const wrapper = mount(UiCombobox, {
      props: { options, allowCustom: true, ariaLabel: 'Discipline' },
    });
    const input = wrapper.get('input[role="combobox"]');
    await input.trigger('focus');
    await input.setValue('editorial');
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('update:modelValue')).toEqual([['editorial']]);

    await input.trigger('focus');
    await input.trigger('keydown', { key: 'Escape' });
    expect(input.attributes('aria-expanded')).toBe('false');
  });

  it('UiCombobox applies a case-sensitive custom filter without creating duplicate labels', async () => {
    const wrapper = mount(UiCombobox, {
      props: {
        options: [
          { value: 'motion', label: 'Motion' },
          { value: 'archive', label: 'Archive', disabled: true },
          { value: 'design', label: 'Design' },
        ],
        allowCustom: true,
        filterOption: (option, query) => query === 'UX' && option.value !== 'motion',
      },
      global: { stubs: { teleport: true } },
    });
    const input = wrapper.get('input[role="combobox"]');
    const optionLabels = () => wrapper.findAll('[role="option"]').map((option) => option.text());

    await input.setValue('   ');
    expect(optionLabels()).toEqual(['Motion', 'Archive', 'Design']);
    await input.setValue('  UX  ');
    expect(optionLabels()).toEqual(['Archive', 'Design', 'UX']);
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('update:modelValue')).toEqual([['design']]);

    await input.setValue('  MoTiOn  ');
    expect(wrapper.get('.ui-combobox__empty').text()).toBe('No results');
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('update:modelValue')).toEqual([['design']]);
    wrapper.unmount();
  });
});

describe('multi-select selection', () => {
  it('UiMultiSelect renders removable tags and toggles options', async () => {
    const wrapper = mount(UiMultiSelect, {
      props: { options, modelValue: ['design'], ariaLabel: 'Disciplines' },
    });
    const tags = wrapper.findAll('.ui-multiselect__tag');
    expect(tags).toHaveLength(1);
    expect(tags[0]?.text()).toContain('Design');
    expect(wrapper.get('[role="listbox"]').attributes('aria-multiselectable')).toBe('true');

    const optionButtons = wrapper.findAll('.ui-combobox__option');
    const motion = optionButtons[1];
    expect(motion).toBeDefined();
    await motion?.trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([['design', 'motion']]);

    await wrapper.get('.ui-multiselect__tag .ui-tag__remove').trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([[]]);
  });

  it('UiMultiSelect enforces the selection limit and clears on request', async () => {
    const wrapper = mount(UiMultiSelect, {
      props: { options, modelValue: ['design'], maxSelected: 1, ariaLabel: 'Disciplines' },
    });
    const optionButtons = wrapper.findAll('.ui-combobox__option');
    expect(optionButtons[1]?.attributes('disabled')).toBeDefined();
    await wrapper.get('.ui-multiselect__clear').trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([[]]);
  });
});

describe('command palette', () => {
  it('UiCommand filters commands and reports selection', async () => {
    const wrapper = mount(UiCommand, {
      props: {
        open: true,
        items: [
          { id: 'settings', label: 'Open settings', group: 'Navigate', shortcut: 'G S' },
          { id: 'theme', label: 'Toggle theme', group: 'Appearance' },
          { id: 'docs', label: 'Search docs', group: 'Navigate' },
        ],
      },
    });
    expect(wrapper.element.tagName).toBe('DIALOG');
    expect(wrapper.findAll('.ui-command__option')).toHaveLength(3);
    expect(wrapper.findAll('.ui-command__group-label')).toHaveLength(3);

    const input = wrapper.get('.ui-command__input');
    await input.setValue('  NAVIGATE  ');
    expect(wrapper.findAll('[role="option"]').map((option) => option.text())).toEqual([
      expect.stringContaining('Open settings'),
      'Search docs',
    ]);
    await input.setValue('theme');
    expect(wrapper.findAll('.ui-command__option')).toHaveLength(1);
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ id: 'theme' });
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
    expect(wrapper.attributes('open')).toBe('');
    await wrapper.setProps({ open: false });
    expect(wrapper.attributes('open')).toBeUndefined();
  });

  it('UiCommand shows the empty state and closes on Escape', async () => {
    const wrapper = mount(UiCommand, {
      props: { defaultOpen: true, items: [{ id: 'settings', label: 'Open settings' }] },
    });
    const input = wrapper.get('.ui-command__input');
    await input.setValue('missing');
    await nextTick();
    expect(wrapper.get('.ui-command__empty').text()).toBe('No matching commands');
    await input.trigger('keydown', { key: 'Escape' });
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
    expect(wrapper.attributes('open')).toBeUndefined();
  });

  it('UiCommand applies a custom filter and selects its first enabled result', async () => {
    const wrapper = mount(UiCommand, {
      props: {
        open: true,
        items: [
          { id: 'theme', label: 'Toggle theme' },
          { id: 'archive', label: 'Archive', group: 'Navigate', disabled: true },
          { id: 'docs', label: 'Search docs', group: 'Navigate' },
        ],
        filterItem: (item, query) => query === 'Quick' && item.group === 'Navigate',
      },
    });
    const input = wrapper.get('input[role="combobox"]');
    const optionLabels = () => wrapper.findAll('[role="option"]').map((option) => option.text());

    await input.setValue('   ');
    expect(optionLabels()).toEqual(['Toggle theme', 'Archive', 'Search docs']);
    await input.setValue('  Quick  ');
    expect(optionLabels()).toEqual(['Archive', 'Search docs']);
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ id: 'docs' });
    wrapper.unmount();
  });
});
