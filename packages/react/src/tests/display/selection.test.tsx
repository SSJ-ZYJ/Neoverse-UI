import { expect, test } from 'bun:test';
import type { Window } from 'happy-dom';
import { act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { UiCombobox, UiCommand, UiMultiSelect } from '../../index.js';
import { withBrowser } from '../browser.test-support';

const options = [
  { value: 'design', label: 'Design', description: 'Visual systems' },
  { value: 'motion', label: 'Motion', description: 'Timing and easing' },
];

function selectionInput(browser: Window) {
  const input = browser.document.querySelector('input');
  if (!input) throw new Error('Missing selection input');
  return {
    search: async (value: string) => {
      await act(async () => {
        input.focus();
        input.value = value;
        input.dispatchEvent(new browser.Event('input', { bubbles: true }));
      });
    },
    select: async () => {
      await act(async () => {
        input.dispatchEvent(new browser.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      });
    },
    optionLabels: () =>
      [...browser.document.querySelectorAll('[role="option"]')].map((option) => option.textContent),
  };
}

test('selection fields and toggles inherit again after a material override', async () => {
  await withBrowser(async ({ browser, render }) => {
    for (const material of ['solid', 'frosted', undefined]) {
      const attrs = {
        options,
        'aria-describedby': 'hint',
        ...(material === undefined ? {} : { 'data-neoverse-material': material }),
      };
      await render(
        <div data-neoverse-material="glass">
          <UiCombobox {...attrs} name="single" value="design" />
          <UiMultiSelect {...attrs} name="multiple" value={['design']} />
        </div>,
      );
      for (const [selector, name] of [
        ['.ui-combobox', 'single'],
        ['.ui-multiselect', 'multiple'],
      ] as const) {
        const shell = browser.document.querySelector(selector);
        if (!shell) throw new Error(`Missing selection field ${name}`);
        const scope = material ? shell : shell.parentElement;
        const input = shell.querySelector('input[role="combobox"]');
        const toggle = shell.querySelector('.ui-combobox__toggle');
        const hidden = shell.querySelector(`input[type="hidden"][name="${name}"]`);
        expect(shell.getAttribute('data-neoverse-material')).toBe(material ?? null);
        expect(input?.closest('[data-neoverse-material]')).toBe(scope);
        expect(toggle?.closest('[data-neoverse-material]')).toBe(scope);
        expect(input?.getAttribute('aria-describedby')).toBe('hint');
        expect(hidden?.getAttribute('value')).toBe('design');
      }
    }
  });
});

test('combobox exposes a labelled listbox and its selected value', () => {
  const html = renderToStaticMarkup(
    <UiCombobox
      options={options}
      value="design"
      ariaLabel="Discipline"
      placeholder="Choose a discipline"
    />,
  );
  expect(html).toContain('role="combobox"');
  expect(html).toContain('aria-label="Discipline"');
  expect(html).toContain('aria-controls');
  expect(html).toContain('aria-autocomplete="list"');
  expect(html).toContain('value="Design"');
  expect(html).toContain('role="listbox"');
  expect(html).not.toContain('popover="manual"');
  expect(html).toContain('aria-label="Toggle options"');
});

test('combobox applies a case-sensitive custom filter without creating duplicate labels', async () => {
  await withBrowser(async ({ browser, render }) => {
    const changes: Array<string | number | null> = [];
    await render(
      <UiCombobox
        options={[
          { value: 'motion', label: 'Motion' },
          { value: 'archive', label: 'Archive', disabled: true },
          { value: 'design', label: 'Design' },
        ]}
        allowCustom
        filterOption={(option, query) => query === 'UX' && option.value !== 'motion'}
        onValueChange={(value) => changes.push(value)}
      />,
    );
    const input = selectionInput(browser);

    await input.search('   ');
    expect(input.optionLabels()).toEqual(['Motion', 'Archive', 'Design']);
    await input.search('  UX  ');
    expect(input.optionLabels()).toEqual(['Archive', 'Design', 'UX']);
    await input.select();
    expect(changes).toEqual(['design']);

    await input.search('  MoTiOn  ');
    expect(browser.document.querySelector('.ui-combobox__empty')?.textContent).toBe('No results');
    await input.select();
    expect(changes).toEqual(['design']);
  });
});

test('multi-select exposes removable tags and multiselect semantics', () => {
  const html = renderToStaticMarkup(
    <UiMultiSelect
      options={options}
      value={['design']}
      ariaLabel="Disciplines"
      name="disciplines"
    />,
  );
  expect(html).toContain('ui-multiselect__tag');
  expect(html).toContain('aria-label="Remove: Design"');
  expect(html).toContain('aria-multiselectable="true"');
  expect(html).toContain('aria-label="Clear selection"');
  expect(html).toContain('type="hidden" name="disciplines" value="design"');
  expect(html).toContain('placeholder=""');
});

test('command palette exposes grouped options and keyboard targets', () => {
  const html = renderToStaticMarkup(
    <UiCommand
      defaultOpen
      items={[
        { id: 'settings', label: 'Open settings', group: 'Navigate', shortcut: 'G S' },
        { id: 'theme', label: 'Toggle theme', group: 'Appearance' },
      ]}
    />,
  );
  const dialog = html.match(/<dialog\b[^>]*>/)?.[0];
  expect(dialog).toContain(' class="ui-command"');
  expect(dialog).toContain(' aria-label="Command palette"');
  expect(html).toContain('ui-command__group-label');
  expect(html).toContain('role="listbox"');
  expect(html).toContain('aria-autocomplete="list"');
  expect(html).toContain('G S');
  expect(html).toContain('aria-label="Close command palette"');
});

test('command palette applies a custom filter and selects its first enabled result', async () => {
  await withBrowser(async ({ browser, render }) => {
    const selected: string[] = [];
    await render(
      <UiCommand
        open
        items={[
          { id: 'theme', label: 'Toggle theme' },
          { id: 'archive', label: 'Archive', group: 'Navigate', disabled: true },
          { id: 'docs', label: 'Search docs', group: 'Navigate' },
        ]}
        filterItem={(item, query) => query === 'Quick' && item.group === 'Navigate'}
        onSelect={(item) => selected.push(item.id)}
      />,
    );
    const input = selectionInput(browser);

    await input.search('   ');
    expect(input.optionLabels()).toEqual(['Toggle theme', 'Archive', 'Search docs']);
    await input.search('  Quick  ');
    expect(input.optionLabels()).toEqual(['Archive', 'Search docs']);
    await input.select();
    expect(selected).toEqual(['docs']);
  });
});
