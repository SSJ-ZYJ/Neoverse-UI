import { afterAll, afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { act, createRef, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  getSurfaceClass,
  isGlassSurface,
  UiAction,
  UiBreadcrumb,
  UiButton,
  UiCard,
  UiCheckbox,
  UiDatePicker,
  UiDisclosure,
  UiDock,
  UiField,
  UiIconButton,
  UiInput,
  UiMultiSelect,
  UiNotice,
  UiNumberInput,
  UiRadioGroup,
  UiSearchBox,
  UiSelect,
  UiSurface,
  UiSwitch,
  UiTable,
  UiTextarea,
  UiTimePicker,
  uiActionClassName,
} from '../../index.js';

const options = [
  { value: 'native', label: 'Native' },
  { value: 'remote', label: 'Remote', description: 'Hosted runtime' },
];

describe('server-rendered consumer markup', () => {
  const browser = new Window();
  afterAll(() => browser.happyDOM.close());
  const render = (node: ReactNode) => {
    const container = browser.document.createElement('div');
    container.innerHTML = renderToStaticMarkup(node);
    return container;
  };

  test('readonly numbers keep constraints and localized disabled steppers', () => {
    const host = render(
      <UiInput
        type="number"
        name="amount"
        defaultValue="1.5"
        min={0}
        max={2}
        step={0.5}
        incrementLabel="增加"
        decrementLabel="减少"
        readOnly
      />,
    );
    const input = host.querySelector('input');
    expect(input?.name).toBe('amount');
    expect(input?.step).toBe('0.5');
    expect(input?.min).toBe('0');
    expect(input?.max).toBe('2');
    expect(input?.readOnly).toBe(true);
    for (const label of ['增加', '减少']) {
      expect(host.querySelector(`button[aria-label="${label}"]:disabled`)).not.toBeNull();
    }
  });

  test('form controls keep material on the shell and native attributes on the field', () => {
    const host = render(
      <>
        <UiInput
          type="email"
          name="email"
          className="consumer-input"
          data-neoverse-material="frosted"
          validation="error"
          readOnly
        />
        <UiInput type="number" name="port" data-neoverse-material="solid" />
        <UiTextarea name="notes" rows={4} className="consumer-notes" />
        <UiSelect name="runtime" data-neoverse-material="solid" value="native" options={options} />
      </>,
    );
    expect(host.querySelector('input[data-neoverse-material]')).toBeNull();
    const email = host.querySelector(
      '[data-neoverse-material="frosted"] input.consumer-input[type="email"][name="email"]',
    );
    expect(email?.getAttribute('aria-invalid')).toBe('true');
    expect(email?.hasAttribute('readonly')).toBe(true);
    expect(email?.parentElement?.getAttribute('data-caret')).toBe('native');
    expect(
      host.querySelector('[data-neoverse-material="solid"] input[name="port"]'),
    ).not.toBeNull();
    const notes = host.querySelector('.consumer-notes[data-caret="native"] textarea[name="notes"]');
    expect(notes?.getAttribute('rows')).toBe('4');
    expect(notes?.hasAttribute('data-neoverse-size-motion')).toBe(true);
    const select = host.querySelector('details[data-neoverse-material="solid"]');
    const trigger = select?.querySelector('summary[role="combobox"]');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(trigger?.getAttribute('aria-haspopup')).toBe('listbox');
    expect(select?.querySelector('[role="listbox"]')).not.toBeNull();
    expect(select?.querySelector('[popover="auto"]')).toBeNull();
    expect(
      select?.querySelector('input[type="hidden"][name="runtime"]')?.getAttribute('value'),
    ).toBe('native');
  });

  test('a local glass pass covers the whole field, not just the editable text', () => {
    const scope = {
      'data-neoverse-material': 'glass',
      'data-neoverse-glass-edge-pass': 'css',
    } as const;
    const host = render(
      <section data-neoverse-material="solid">
        <UiDatePicker {...scope} name="arrival" />
        <UiTimePicker {...scope} name="start" />
        <UiSearchBox {...scope} name="query" />
        <UiMultiSelect {...scope} options={options} />
        <UiNumberInput data-neoverse-material="glass" name="count" />
      </section>,
    );
    for (const selector of [
      '.ui-date-picker__field',
      '.ui-time-picker',
      '.ui-search-box__query',
      '.ui-multiselect__field',
    ]) {
      const plate = host.querySelector(selector);
      expect(plate?.closest('[data-neoverse-glass-edge-pass="css"]')).toBeTruthy();
      const owner = plate?.closest('[data-neoverse-material]');
      expect(owner?.getAttribute('data-neoverse-material')).toBe('glass');
    }
    const step = host.querySelector('.ui-input-number__step');
    expect(step?.closest('[data-neoverse-material="glass"]')?.querySelector('input')?.name).toBe(
      'count',
    );
  });

  test('readonly choices and validation messages expose native and accessible state', () => {
    const host = render(
      <>
        <UiSelect readOnly validation="warning" value="native" options={options} />
        <UiSwitch name="sync" defaultChecked validation="success">
          Sync automatically
        </UiSwitch>
        <UiField
          controlId="email"
          label="Email"
          description="Release notifications"
          message="Enter a valid email."
          validation="error"
          required
        >
          <input id="email" />
        </UiField>
      </>,
    );
    const select = host.querySelector('[role="combobox"]');
    expect(select?.getAttribute('aria-disabled')).toBe('true');
    expect(select?.getAttribute('data-validation')).toBe('warning');
    const toggle = host.querySelector(
      '[data-validation="success"] input[role="switch"][type="checkbox"]',
    );
    expect(toggle?.hasAttribute('checked')).toBe(true);
    expect(toggle?.hasAttribute('aria-checked')).toBe(false);
    expect(host.querySelector('label[for="email"]')?.textContent).toContain('Email');
    expect(host.querySelector('[data-validation="error"] #email-message')?.textContent).toBe(
      'Enter a valid email.',
    );
  });

  test('surfaces preserve local and inherited Glass and consumer host semantics', () => {
    const host = render(
      <>
        <UiSurface id="local" surface="glass-elevated" />
        <UiSurface
          id="visible"
          surface="glass-subtle"
          glassNesting="local"
          contentOverflow="visible"
        />
        <UiSurface id="nested" surface="glass-subtle" glassNesting="inherit" />
        <UiCard>Default card</UiCard>
        <UiCard as="article" id="reading-card" surface="glass-elevated" className="docs-card">
          Article content
        </UiCard>
        <UiCard as="a" href="/docs" surface="subtle">
          Open docs
        </UiCard>
      </>,
    );
    expect(host.querySelector('#local')?.getAttribute('data-neoverse-glass-nesting')).toBe('local');
    const visible = host.querySelector('#visible.material-glass-subtle');
    expect(visible?.getAttribute('data-neoverse-glass-nesting')).toBe('local');
    expect(visible?.getAttribute('data-neoverse-surface-overflow')).toBe('visible');
    expect(host.querySelector('#nested')?.getAttribute('data-neoverse-glass-nesting')).toBe(
      'inherit',
    );
    expect(host.querySelector('.material-role-panel[data-surface="auto"]')?.textContent).toBe(
      'Default card',
    );
    expect(
      host.querySelector('article#reading-card.docs-card.material-glass-elevated')?.textContent,
    ).toBe('Article content');
    expect(host.querySelector('a.ui-surface-subtle[href="/docs"]')?.textContent).toBe('Open docs');
  });

  test('compact docks expose a named navigation region and trailing controls', () => {
    const host = render(
      <UiDock
        aria-label="Primary navigation"
        compact
        trailing={<button type="button">Language</button>}
      >
        Navigation
      </UiDock>,
    );
    const nav = host.querySelector('nav[aria-label="Primary navigation"].ui-dock--compact');
    expect(nav?.getAttribute('data-surface')).toBe('auto');
    expect(nav?.getAttribute('data-neoverse-surface-hover')).toBe('static');
    expect(nav?.textContent).toContain('Navigation');
    expect(nav?.querySelector('button')?.textContent).toBe('Language');
  });

  test('a scrollable table retains its caption, cells and consumer attributes', () => {
    const host = render(
      <UiTable
        glassNesting="inherit"
        caption="Runtime support"
        aria-label="Runtime support"
        className="consumer-table"
      >
        <tbody>
          <tr>
            <td>Ready</td>
          </tr>
        </tbody>
      </UiTable>,
    );
    const table = host.querySelector('[data-ui-table-region] table.consumer-table');
    expect(table?.getAttribute('aria-label')).toBe('Runtime support');
    expect(table?.getAttribute('data-neoverse-glass-nesting')).toBe('inherit');
    expect(table?.hasAttribute('glassNesting')).toBe(false);
    expect(table?.querySelector('caption')?.textContent).toBe('Runtime support');
    expect(table?.querySelector('td')?.textContent).toBe('Ready');
    expect(table?.classList.contains('ui-table--striped')).toBe(true);
    expect(table?.classList.contains('ui-table--hoverable')).toBe(true);
  });

  test('stacked tables keep a single readable heading for each labeled action cell', () => {
    const host = render(
      <UiTable stacked caption="Members">
        <thead>
          <tr>
            <th id="access" scope="col">
              Access
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td headers="access" data-label="Access">
              <button type="button">Review</button>
            </td>
          </tr>
        </tbody>
      </UiTable>,
    );
    const table = host.querySelector('table');
    expect(table?.textContent).toBe('MembersAccessReview');
    const header = table?.querySelector('th[scope="col"]');
    expect(table?.querySelector('td')?.getAttribute('headers')).toBe(header?.id);
    expect(table?.querySelector('button')?.disabled).toBe(false);
  });

  test('disclosures render open native details with a named summary', () => {
    const host = render(
      <UiDisclosure
        id="implementation-notes"
        open
        className="consumer-disclosure"
        summary="Implementation notes"
      >
        Use semantic tokens.
      </UiDisclosure>,
    );
    const details = host.querySelector('details#implementation-notes.consumer-disclosure[open]');
    expect(details?.querySelector('summary')?.textContent).toBe('Implementation notes');
    expect(details?.textContent).toContain('Use semantic tokens.');
  });

  test('breadcrumbs expose one current page and pass explicit overrides to custom links', () => {
    const items = [
      { label: 'Home', href: '/' },
      { label: 'Docs', href: '/docs' },
      { label: 'Navigation' },
    ];
    const nav = render(
      <UiBreadcrumb ariaLabel="Documentation breadcrumb" items={items} />,
    ).querySelector('nav[aria-label="Documentation breadcrumb"]');
    expect(nav?.querySelectorAll('ol li')).toHaveLength(3);
    expect(nav?.querySelector('a[href="/"]')?.textContent).toBe('Home');
    expect(nav?.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(nav?.querySelector('[aria-current="page"]')?.textContent).toBe('Navigation');
    const custom = render(
      <UiBreadcrumb
        items={[
          { label: 'Home', current: true },
          { label: 'Docs', href: '/docs' },
        ]}
        separator="/"
        renderItem={({ item, current }) =>
          current ? <strong>{item.label}</strong> : <a href={item.href}>{item.label}</a>
        }
      />,
    );
    expect(custom.querySelector('strong')?.textContent).toBe('Home');
    expect(custom.querySelector('a[href="/docs"]')?.textContent).toBe('Docs');
    expect(custom.querySelector('[aria-hidden="true"]')?.textContent).toBe('/');
  });
});

test('consumer classes compose with semantic action and surface presets', () => {
  expect(getSurfaceClass('frosted')).toContain('material-frosted');
  expect(isGlassSurface('glass-elevated')).toBe(true);
  expect(isGlassSurface('frosted')).toBe(false);
  const classes = uiActionClassName({ variant: 'secondary', size: 'sm', surface: 'glass-subtle' });
  expect(classes.split(' ')).toEqual(
    expect.arrayContaining([
      'ui-button',
      'ui-action',
      'ui-button--secondary',
      'ui-action--sm',
      'material-glass-subtle',
    ]),
  );
  expect(classes).not.toContain('focus-visible:');
  const custom = uiActionClassName({ className: 'docs-specific-layout' });
  expect(custom).toContain('ui-button--primary');
  expect(custom).toContain('docs-specific-layout');
});

describe('mounted React controls', () => {
  let browser: Window;
  let root: Root;
  let container: HTMLElement;
  const previous = new Map<string, PropertyDescriptor | undefined>();
  beforeEach(() => {
    browser = new Window();
    for (const [name, value] of Object.entries({
      window: browser,
      document: browser.document,
      IS_REACT_ACT_ENVIRONMENT: true,
    })) {
      previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
      Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    }
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
  });
  afterEach(async () => {
    try {
      await act(() => root.unmount());
      await browser.happyDOM.close();
    } finally {
      for (const [name, descriptor] of previous) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor);
        else Reflect.deleteProperty(globalThis, name);
      }
    }
  });

  test('switching a focused input to password removes the clear prefix without replacing the input', async () => {
    await act(() => root.render(<UiInput type="text" defaultValue="example" />));
    const input = container.querySelector('input');
    if (!input) throw new Error('Missing input');
    await act(() => {
      input.focus();
      input.setSelectionRange(3, 3);
      document.dispatchEvent(new browser.Event('selectionchange') as unknown as Event);
    });
    expect(container.querySelector('.ui-input-caret')?.textContent).toBe('exa');
    await act(() => root.render(<UiInput type="password" defaultValue="example" />));
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe('example');
    expect(container.querySelector('.ui-input-caret')?.textContent).toMatch(/^[\u2022\u25cf]{3}$/);
  });

  test('native checkbox and radio clicks update callbacks and submitted values', async () => {
    const changes: (string | number | boolean)[] = [];
    await act(() =>
      root.render(
        <form>
          <UiCheckbox
            name="notifications"
            value="yes"
            onCheckedChange={(value) => changes.push(value)}
          >
            Release notifications
          </UiCheckbox>
          <UiRadioGroup
            name="runtime"
            aria-label="Runtime"
            defaultValue="native"
            options={options}
            onValueChange={(value) => changes.push(value)}
          />
        </form>,
      ),
    );
    const form = browser.document.querySelector('form');
    if (!form) throw new Error('Missing form');
    const checkbox = container.querySelector<HTMLInputElement>('input[type="checkbox"]');
    const remote = container.querySelector<HTMLInputElement>(
      '[role="radiogroup"] input[type="radio"][value="remote"]',
    );
    expect(new browser.FormData(form).get('runtime')).toBe('native');
    await act(() => checkbox?.click());
    await act(() => remote?.click());
    expect(changes).toEqual([true, 'remote']);
    const data = new browser.FormData(form);
    expect(data.getAll('runtime')).toEqual(['remote']);
    expect(data.get('notifications')).toBe('yes');
    await act(() => checkbox?.click());
    expect(changes).toEqual([true, 'remote', false]);
    expect(new browser.FormData(form).has('notifications')).toBe(false);
  });

  test('a ref activates a native button but loading or disabled buttons cannot submit again', async () => {
    const ref = createRef<HTMLButtonElement>();
    let clicks = 0;
    const click = () => {
      clicks++;
    };
    await act(() =>
      root.render(
        <UiButton ref={ref} onClick={click} name="copy" aria-busy={false}>
          Copy
        </UiButton>,
      ),
    );
    expect(ref.current).toBe(container.querySelector('button'));
    expect(ref.current?.name).toBe('copy');
    expect(ref.current?.type).toBe('button');
    expect(ref.current?.getAttribute('aria-busy')).toBe('false');
    await act(() => ref.current?.click());
    expect(clicks).toBe(1);
    await act(() =>
      root.render(
        <UiButton loading ref={ref} onClick={click} type="submit">
          Save
        </UiButton>,
      ),
    );
    expect(ref.current?.textContent).toContain('Save');
    expect(ref.current?.disabled).toBe(true);
    expect(ref.current?.type).toBe('submit');
    expect(ref.current?.getAttribute('aria-busy')).toBe('true');
    await act(() => ref.current?.click());
    await act(() =>
      root.render(
        <UiButton disabled ref={ref} onClick={click}>
          Save
        </UiButton>,
      ),
    );
    expect(ref.current?.disabled).toBe(true);
    await act(() => ref.current?.click());
    expect(clicks).toBe(1);
  });

  test('notices expose their action and forward clicks without an empty default action', async () => {
    let clicks = 0;
    await act(() =>
      root.render(
        <UiNotice
          as="aside"
          id="migration-note"
          variant="warning"
          className="docs-callout"
          onClick={() => clicks++}
          action={<button type="button">Review</button>}
        >
          Read before continuing
        </UiNotice>,
      ),
    );
    const notice = container.querySelector('aside#migration-note.docs-callout.ui-notice--warning');
    expect(notice?.textContent).toContain('Read before continuing');
    await act(() => notice?.querySelector('button')?.click());
    expect(clicks).toBe(1);
    await act(() => root.render(<UiNotice>Details</UiNotice>));
    expect(container.querySelector('div.ui-notice--neutral')?.textContent).toBe('Details');
    expect(container.querySelector('.ui-notice__action')).toBeNull();
  });

  test('icon buttons expose a label, hide the glyph and block activation during loading', async () => {
    let clicks = 0;
    const click = () => {
      clicks++;
    };
    await act(() =>
      root.render(
        <UiIconButton
          label="Open settings"
          variant="ghost"
          size="sm"
          surface="none"
          name="settings"
          onClick={click}
        >
          gear
        </UiIconButton>,
      ),
    );
    const button = container.querySelector('button');
    expect(button?.type).toBe('button');
    expect(button?.name).toBe('settings');
    expect(button?.getAttribute('aria-label')).toBe('Open settings');
    expect(button?.getAttribute('data-surface')).toBe('none');
    expect(button?.querySelector('[aria-hidden="true"]')?.textContent).toBe('gear');
    await act(() => button?.click());
    expect(clicks).toBe(1);
    await act(() =>
      root.render(
        <UiIconButton label="Refresh" loading onClick={click}>
          refresh
        </UiIconButton>,
      ),
    );
    const loading = container.querySelector('button');
    expect(loading?.disabled).toBe(true);
    expect(loading?.getAttribute('aria-busy')).toBe('true');
    await act(() => loading?.click());
    expect(clicks).toBe(1);
  });

  test('disabled action and icon links cancel navigation and stop parent activation', async () => {
    const calls: string[] = [];
    document.body.addEventListener('click', () => calls.push('parent'));
    await act(() =>
      root.render(
        <>
          <UiIconButton as="a" label="Settings" href="/settings" target="_blank" rel="noreferrer">
            gear
          </UiIconButton>
          <UiIconButton
            as="a"
            label="Locked"
            href="/settings"
            disabled
            onClick={() => calls.push('icon')}
          >
            gear
          </UiIconButton>
          <UiAction href="/docs" size="lg" disabled onClick={() => calls.push('action')}>
            Read docs
          </UiAction>
        </>,
      ),
    );
    const link = container.querySelector('a[aria-label="Settings"][href="/settings"]');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noreferrer');
    const disabled = container.querySelectorAll('a[aria-disabled="true"]');
    expect(disabled).toHaveLength(2);
    for (const anchor of disabled) {
      expect(anchor.hasAttribute('href')).toBe(false);
      expect(anchor.getAttribute('tabindex')).toBe('-1');
      const click = new browser.MouseEvent('click', { bubbles: true, cancelable: true });
      await act(() => {
        anchor.dispatchEvent(click as unknown as Event);
      });
      expect(click.defaultPrevented).toBe(true);
    }
    expect(calls).toEqual([]);
  });
});
