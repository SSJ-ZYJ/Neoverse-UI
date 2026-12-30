import { expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  UiCodeBlock,
  UiHoverCard,
  UiImagePreview,
  UiProse,
  UiTableOfContents,
} from '../../index.js';

test('prose and code block keep their shared semantic recipes on the server', () => {
  const html = renderToStaticMarkup(
    <div>
      <UiProse as="section" measure="wide">
        <h2>Heading</h2>
      </UiProse>
      <UiCodeBlock
        code={'const a = 1;\nconst b = 2;'}
        language="ts"
        title="example.ts"
        showLineNumbers
        highlight={[11]}
        startLine={10}
        wrap
        collapsible
      />
    </div>,
  );
  expect(html).toContain('<section class="neoverse-prose ui-prose ui-prose--wide">');
  expect(html).toContain('data-line-numbers');
  expect(html).toContain('data-wrap');
  expect(html).toContain('data-collapsed');
  expect(html).toContain('class="line highlighted"');
  expect(html).toContain('aria-label="Copy code"');
  expect(html).toContain('aria-expanded="false"');
});

test('code block switches languages and copies the displayed variant', async () => {
  const browser = new Window();
  const copies: string[] = [];
  const globals = {
    window: browser,
    document: browser.document,
    navigator: { clipboard: { writeText: async (text: string) => void copies.push(text) } },
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const [name, value] of Object.entries(globals)) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  }
  const container = browser.document.createElement('div');
  browser.document.body.append(container);
  const root = createRoot(container as unknown as Element);

  try {
    await act(async () => {
      root.render(
        <UiCodeBlock
          languageLabel="Example language"
          renderLanguageIcon={(language) =>
            language === 'ts' ? <svg data-project-icon="typescript" aria-hidden="true" /> : null
          }
          variants={[
            { language: 'ts', label: 'TypeScript', code: 'const count = 2;' },
            { language: 'custom', label: 'Custom', code: 'count = 2\n\nprint(count)\n' },
          ]}
        >
          <span>Custom slot</span>
        </UiCodeBlock>,
      );
    });
    const tablist = container.querySelector('[role="tablist"]');
    const tabs = Array.from(container.querySelectorAll('[role="tab"]'));
    const copy = container.querySelector('[aria-label="Copy code"]');
    expect(tablist?.getAttribute('aria-label')).toBe('Example language');
    expect(tabs).toHaveLength(2);
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true');
    expect(tabs[0]?.getAttribute('tabindex')).toBe('0');
    expect(tabs[1]?.getAttribute('tabindex')).toBe('-1');
    expect(container.querySelector('pre')?.getAttribute('role')).toBe('tabpanel');
    expect(container.querySelector('pre')?.classList.contains('ui-scrollbar-target')).toBe(true);
    expect(tablist?.classList.contains('ui-scrollbar-target')).toBe(false);
    expect(container.querySelector('.ui-code-block__tab-indicator')).not.toBeNull();
    expect(container.querySelector('code')?.textContent).toBe('const count = 2;');
    const icon = container.querySelector('svg[data-project-icon="typescript"]');
    expect(icon?.parentElement?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('[data-language-icon="ts"]')).toBeNull();
    await act(async () => {
      copy?.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
    });
    expect(copy?.getAttribute('aria-label')).toBe('Copied');
    expect(copy?.hasAttribute('data-copied')).toBe(true);

    const custom = tabs[1];
    if (custom) {
      await act(async () => {
        custom.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
      });
    }
    expect(container.querySelector('pre')?.getAttribute('data-language')).toBe('custom');
    const activeTab = container.querySelector('[role="tab"][aria-selected="true"]');
    expect(activeTab?.querySelector('svg[data-project-icon="typescript"]')).toBeNull();
    expect(activeTab?.querySelector('[data-language-icon="custom"]')).not.toBeNull();
    expect(
      Array.from(container.querySelectorAll('code .line'), (line) => line.textContent),
    ).toEqual(['count = 2', '\u00a0', 'print(count)']);
    expect(copy?.getAttribute('aria-label')).toBe('Copy code');
    await act(async () => {
      copy?.dispatchEvent(new browser.MouseEvent('click', { bubbles: true }));
    });
    expect(copies).toEqual(['const count = 2;', 'count = 2\n\nprint(count)\n']);

    if (custom) {
      await act(async () => {
        custom.dispatchEvent(
          new browser.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
        );
      });
    }
    expect(container.querySelector('pre')?.getAttribute('data-language')).toBe('ts');
  } finally {
    await act(async () => root.unmount());
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});

test('code block renders tokens from the active variant instead of the single source', () => {
  const html = renderToStaticMarkup(
    <UiCodeBlock
      code="Fallback"
      variants={[{ language: 'ts', code: 'a < b' }]}
      renderVariant={({ language, code }) => <span data-syntax={language}>{code}</span>}
    />,
  );
  expect(html).toContain('<span data-syntax="ts">a &lt; b</span>');
  expect(html).not.toContain('Fallback');
});

test('code block stacks language tabs only for multi-variant headers', () => {
  const stacked = renderToStaticMarkup(
    <UiCodeBlock
      appearance="stacked"
      title="example.ts"
      variants={[
        { language: 'ts', label: 'TypeScript', code: 'const count = 2;' },
        { language: 'py', label: 'Python', code: 'count = 2' },
      ]}
    />,
  );
  expect(stacked).toContain('data-appearance="stacked"');
  expect(stacked).toContain('role="tablist"');
  expect(stacked).toContain('ui-code-block__tab-indicator');
  expect(stacked).toContain('example.ts');

  const single = renderToStaticMarkup(
    <UiCodeBlock appearance="stacked" language="ts" code="const count = 2;" />,
  );
  expect(single).not.toContain('data-appearance');
  expect(single).not.toContain('ui-code-block__tab-indicator');
  expect(single).toContain('ui-code-block__language-badge');
});

test('code block keeps custom children when no language variants are supplied', () => {
  const html = renderToStaticMarkup(
    <UiCodeBlock language="text" variants={[]}>
      <span data-token="comment">Custom source</span>
    </UiCodeBlock>,
  );
  expect(html).not.toContain('<select');
  expect(html).toContain('<span data-token="comment">Custom source</span>');
});

test('table of contents exposes depth and the current location', () => {
  const html = renderToStaticMarkup(
    <UiTableOfContents
      ariaLabel="On this page"
      maxLevel={2}
      items={[
        { id: 'intro', label: 'Intro', level: 1 },
        { id: 'details', label: 'Details', level: 2 },
        { id: 'deep', label: 'Deep', level: 3 },
      ]}
    />,
  );
  expect(html).toContain('aria-label="On this page"');
  expect(html.match(/<a /g)).toHaveLength(2);
  expect(html).toContain('aria-current="location"');
  expect(html).toContain('--ui-toc-level:1');
});

test('an author can number the contents without changing the current anchor', () => {
  const html = renderToStaticMarkup(
    <UiTableOfContents
      appearance="numbered"
      ariaLabel="On this page"
      activeId="details"
      items={[
        { id: 'intro', label: 'Intro' },
        { id: 'details', label: 'Details', level: 2 },
      ]}
    />,
  );
  const { document } = new Window();
  document.body.innerHTML = html;
  const current = document.querySelector('a[aria-current="location"]');
  expect(current?.getAttribute('href')).toBe('#details');
  expect(current?.querySelector('[aria-hidden="true"]')?.textContent).toBe('2');
});

test('hover card exposes a button trigger and a labelled dialog panel', () => {
  const html = renderToStaticMarkup(
    <UiHoverCard ariaLabel="Author details" openDelay={0} trigger="Author">
      <p>Biography</p>
    </UiHoverCard>,
  );
  expect(html).toContain('<button class="ui-hover-card__trigger" type="button"');
  expect(html).toContain('aria-haspopup="dialog"');
  expect(html).toContain('role="dialog"');
  expect(html).toContain('aria-label="Author details"');
  expect(html).not.toContain('popover=');
});

test('image preview keeps labelled zoom and close controls on the server', () => {
  const html = renderToStaticMarkup(
    <UiImagePreview
      src="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>"
      alt="Sample"
      caption="Sample caption"
    />,
  );
  expect(html).toContain('<dialog class="ui-image-preview"');
  expect(html).toContain('aria-label="Sample"');
  expect(html).toContain('class="ui-image-preview__zoom">100%');
  expect(html).toContain('aria-label="Zoom in"');
  expect(html).toContain('aria-label="Zoom out"');
  expect(html).toContain('aria-label="Reset zoom"');
  expect(html).toContain('aria-label="Close preview"');
  expect(html).toContain('Sample caption');
});
