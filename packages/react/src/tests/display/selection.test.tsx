import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { UiCombobox, UiCommand, UiMultiSelect } from '../../index.js';

const options = [
  { value: 'design', label: 'Design', description: 'Visual systems' },
  { value: 'motion', label: 'Motion', description: 'Timing and easing' },
];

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
  expect(html).toContain('data-neoverse-overlay-motion="local"');
  expect(html).toContain('aria-label="Toggle options"');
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
  expect(html).toContain('<dialog class="ui-command" aria-label="Command palette"');
  expect(html).toContain('ui-command__group-label');
  expect(html).toContain('role="listbox"');
  expect(html).toContain('aria-autocomplete="list"');
  expect(html).toContain('G S');
  expect(html).toContain('aria-label="Close command palette"');
});
