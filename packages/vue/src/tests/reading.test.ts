import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { h } from 'vue';
import UiCodeBlock from '../components/display/UiCodeBlock.vue';
import UiProse from '../components/display/UiProse.vue';
import UiTableOfContents from '../components/navigation/UiTableOfContents.vue';
import UiHoverCard from '../components/overlays/UiHoverCard.vue';
import UiImagePreview from '../components/overlays/UiImagePreview.vue';

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'clipboard');
  document.body.innerHTML = '';
});

describe('reading and content components', () => {
  it('UiProse keeps the prose recipe and exposes measure control', () => {
    const wrapper = mount(UiProse, {
      props: { as: 'section', measure: 'wide' },
      slots: { default: '<h2>Heading</h2><p>Body</p>' },
    });
    expect(wrapper.element.tagName).toBe('SECTION');
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['neoverse-prose', 'ui-prose', 'ui-prose--wide']),
    );
    expect(wrapper.get('h2').text()).toBe('Heading');

    const unmeasured = mount(UiProse, { props: { measure: 'none' } });
    expect(unmeasured.classes()).not.toContain('ui-prose--reading');
  });

  it('UiProse transfers scrolling to the fenced code and releases replaced content', async () => {
    const wrapper = mount(UiProse, {
      slots: { default: '<pre><code>example</code></pre><table><tbody /></table>' },
    });
    const pre = wrapper.get('pre').element;
    const code = wrapper.get('code').element;
    const table = wrapper.get('table').element;
    expect(pre.classList).toContain('ui-scrollbar-target');
    expect(table.classList).toContain('ui-scrollbar-target');

    pre.setAttribute('data-language', 'ts');
    await vi.waitFor(() => expect(code.classList).toContain('ui-scrollbar-target'));
    expect(pre.classList).not.toContain('ui-scrollbar-target');
    pre.remove();
    await vi.waitFor(() => expect(code.classList).not.toContain('ui-scrollbar-target'));
    wrapper.unmount();
    expect(table.classList).not.toContain('ui-scrollbar-target');
  });

  it('UiCodeBlock renders numbered lines, highlights, and collapse state', async () => {
    const wrapper = mount(UiCodeBlock, {
      props: {
        code: 'const a = 1;\nconst b = 2;',
        language: 'ts',
        title: 'example.ts',
        showLineNumbers: true,
        highlight: [11],
        collapsible: true,
        startLine: 10,
      },
    });
    expect(wrapper.attributes('data-line-numbers')).toBeDefined();
    expect(wrapper.attributes('data-collapsed')).toBeDefined();
    const lines = wrapper.findAll('.line');
    expect(lines).toHaveLength(2);
    expect(lines[1]?.classes()).toContain('highlighted');
    expect(wrapper.get('code').attributes('style')).toContain('counter-reset');

    const toggle = wrapper.get('.ui-code-block__toggle');
    expect(toggle.attributes('aria-expanded')).toBe('false');
    expect(wrapper.get('pre').classes()).not.toContain('ui-scrollbar-target');
    await toggle.trigger('click');
    expect(toggle.attributes('aria-expanded')).toBe('true');
    expect(wrapper.attributes('data-collapsed')).toBeUndefined();
    expect(wrapper.get('pre').classes()).toContain('ui-scrollbar-target');
    await toggle.trigger('click');
    expect(wrapper.get('pre').classes()).not.toContain('ui-scrollbar-target');
  });

  it('UiCodeBlock copies the source and confirms the copy', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const wrapper = mount(UiCodeBlock, {
      props: { code: 'npm install neoverse', copyLabel: 'Copy', copiedLabel: 'Copied' },
    });
    const button = wrapper.get('.ui-code-block__copy');
    expect(button.attributes('aria-label')).toBe('Copy');
    await button.trigger('click');
    await Promise.resolve();
    expect(writeText).toHaveBeenCalledWith('npm install neoverse');
    expect(button.attributes('aria-label')).toBe('Copied');
  });

  it('UiCodeBlock switches the displayed language and copies the selected source exactly', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const wrapper = mount(UiCodeBlock, {
      props: {
        code: 'Legacy source',
        language: 'legacy',
        languageLabel: 'Example language',
        variants: [
          { language: 'ts', label: 'TypeScript', code: 'const count = 2;' },
          { language: 'custom', label: 'Custom', code: 'count = 2\n\nprint(count)\n' },
          { language: 'empty', code: '' },
        ],
      },
      slots: {
        default: '<span>Custom slot</span>',
        'language-icon': ({ language }: { language: string }) =>
          language === 'ts' ? h('svg', { 'data-project-icon': 'typescript' }) : [],
      },
    });
    const tabs = wrapper.findAll('[role="tab"]');
    const copyButton = wrapper.get('[aria-label="Copy code"]');
    expect(wrapper.find('.ui-code-block__tab-indicator').exists()).toBe(true);
    expect(tabs).toHaveLength(3);
    expect(tabs[0]?.attributes('aria-selected')).toBe('true');
    expect(tabs[0]?.attributes('tabindex')).toBe('0');
    expect(tabs[1]?.attributes('tabindex')).toBe('-1');
    expect(wrapper.get('pre').attributes('role')).toBe('tabpanel');
    expect(wrapper.get('code').text()).toBe('const count = 2;');
    const icon = wrapper.get('svg[data-project-icon="typescript"]');
    expect(icon.element.parentElement?.getAttribute('aria-hidden')).toBe('true');
    expect(wrapper.find('[data-language-icon="ts"]').exists()).toBe(false);
    await copyButton.trigger('click');
    expect(writeText).toHaveBeenLastCalledWith('const count = 2;');
    expect(copyButton.attributes('aria-label')).toBe('Copied');
    expect(copyButton.attributes('data-copied')).toBeDefined();

    await tabs[1]?.trigger('click');
    expect(wrapper.get('pre').attributes('data-language')).toBe('custom');
    const activeTab = wrapper.get('[role="tab"][aria-selected="true"]');
    expect(activeTab.find('svg[data-project-icon="typescript"]').exists()).toBe(false);
    expect(activeTab.get('[data-language-icon="custom"]').isVisible()).toBe(true);
    expect(wrapper.findAll('code .line').map((line) => line.element.textContent)).toEqual([
      'count = 2',
      '\u00a0',
      'print(count)',
    ]);
    expect(copyButton.attributes('aria-label')).toBe('Copy code');
    await copyButton.trigger('click');
    expect(writeText).toHaveBeenLastCalledWith('count = 2\n\nprint(count)\n');

    await tabs[1]?.trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.get('pre').attributes('data-language')).toBe('empty');
    await copyButton.trigger('click');
    expect(writeText).toHaveBeenLastCalledWith('');
    wrapper.unmount();
  });

  it('renders the selected variant as tokens but copies its unmodified source', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const wrapper = mount(UiCodeBlock, {
      props: {
        variants: [
          { language: 'ts', code: 'true' },
          { language: 'py', code: 'True\n' },
        ],
      },
      slots: {
        variant: ({ code, language }) => h('span', { lang: language }, code.trim()),
      },
    });
    expect(wrapper.get('code span[lang="ts"]').text()).toBe('true');
    await wrapper.get('[role="tab"]:last-child').trigger('click');
    expect(wrapper.get('code span[lang="py"]').text()).toBe('True');
    await wrapper.get('[aria-label="Copy code"]').trigger('click');
    expect(writeText).toHaveBeenCalledWith('True\n');
    wrapper.unmount();
  });

  it('UiCodeBlock stacks language tabs only for multi-variant headers', () => {
    const stacked = mount(UiCodeBlock, {
      props: {
        appearance: 'stacked',
        title: 'example.ts',
        variants: [
          { language: 'ts', label: 'TypeScript', code: 'const count = 2;' },
          { language: 'py', label: 'Python', code: 'count = 2' },
        ],
      },
    });
    expect(stacked.attributes('data-appearance')).toBe('stacked');
    expect(stacked.find('[role="tablist"]').exists()).toBe(true);
    expect(stacked.find('.ui-code-block__tab-indicator').exists()).toBe(true);
    expect(stacked.find('.ui-code-block__language-badge').exists()).toBe(false);
    expect(stacked.get('.neoverse-code-block__title').text()).toBe('example.ts');
    stacked.unmount();

    const single = mount(UiCodeBlock, {
      props: {
        appearance: 'stacked',
        language: 'ts',
        code: 'const count = 2;',
      },
    });
    expect(single.attributes('data-appearance')).toBeUndefined();
    expect(single.find('.ui-code-block__language-badge').exists()).toBe(true);
    single.unmount();
  });

  it('UiCodeBlock preserves custom slot rendering and copying without variants', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const wrapper = mount(UiCodeBlock, {
      props: { language: 'text', variants: [] },
      slots: { default: '<span data-token="comment">Custom source</span>' },
    });
    expect(wrapper.find('[role="tablist"]').exists()).toBe(false);
    expect(wrapper.get('[data-token="comment"]').text()).toBe('Custom source');
    await wrapper.get('[aria-label="Copy code"]').trigger('click');
    expect(writeText).toHaveBeenCalledWith('Custom source');
    wrapper.unmount();
  });
});

describe('reading navigation', () => {
  it('UiTableOfContents renders depth-aware links and emits the active id', async () => {
    const wrapper = mount(UiTableOfContents, {
      props: {
        ariaLabel: 'On this page',
        items: [
          { id: 'intro', label: 'Intro', level: 1 },
          { id: 'details', label: 'Details', level: 2 },
          { id: 'deep', label: 'Deep', level: 3 },
        ],
        maxLevel: 2,
      },
    });
    const links = wrapper.findAll('a');
    expect(links).toHaveLength(2);
    expect(links[0]?.attributes('aria-current')).toBe('location');
    expect(links[1]?.attributes('style')).toContain('--ui-toc-level: 1');
    await links[1]?.trigger('click');
    expect(wrapper.emitted('update:activeId')).toEqual([['details']]);
    expect(wrapper.emitted('change')).toEqual([['details']]);

    await wrapper.setProps({ appearance: 'numbered' });
    expect(wrapper.classes()).toContain('ui-toc--numbered');
    expect(wrapper.findAll('.ui-toc__number').map((number) => number.text())).toEqual(['1', '2']);
    expect(links[1]?.attributes('href')).toBe('#details');
    expect(links[1]?.attributes('aria-current')).toBe('location');
  });
});

describe('overlay reading components', () => {
  it('UiHoverCard exposes a button trigger and a labelled dialog panel', async () => {
    const wrapper = mount(UiHoverCard, {
      props: { ariaLabel: 'Author details', openDelay: 0 },
      slots: { trigger: 'Author', default: '<p>Biography</p>' },
    });
    const trigger = wrapper.get('.ui-hover-card__trigger');
    expect(trigger.element.tagName).toBe('BUTTON');
    expect(trigger.attributes('aria-haspopup')).toBe('dialog');
    expect(wrapper.get('.ui-hover-card').attributes('role')).toBe('dialog');
    expect(wrapper.get('.ui-hover-card').attributes('aria-label')).toBe('Author details');
    expect(wrapper.get('.ui-hover-card').classes()).toContain('material-role-overlay');

    await trigger.trigger('click');
    expect(wrapper.emitted('update:open')).toEqual([[true]]);
  });

  it.each(['thumbnail', 'other button', 'keyboard', 'cancelled press', 'no origin'])(
    'UiImagePreview preserves the native opener for activation by %s',
    async (input) => {
      const button = document.createElement('button');
      const thumbnail = document.createElement('img');
      button.append(thumbnail);
      const other = document.createElement('button');
      document.body.append(button, other);
      const origin = input === 'no origin' ? null : thumbnail;
      const wrapper = mount(UiImagePreview, {
        attachTo: document.body,
        props: { src: 'photo.jpg', alt: 'Sample', origin, open: false },
      });
      const dialog = wrapper.get('dialog').element;
      const focused: Element[] = [];
      button.addEventListener('focus', () => {
        if (!dialog.open) focused.push(button);
      });
      try {
        other.focus();
        const target = input === 'other button' ? other : thumbnail;
        target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        if (input === 'cancelled press') {
          target.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }));
        }
        if (input === 'keyboard') {
          other.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        }
        expect(focused).toEqual([]);
        await wrapper.setProps({ open: true });
        const expected = input === 'thumbnail' ? [button] : [];
        expect(focused).toEqual(expected);
        await wrapper.setProps({ src: 'next.jpg', origin: null });
        expect(dialog.open).toBe(true);
        expect(focused).toEqual(expected);
      } finally {
        wrapper.unmount();
      }
    },
  );

  it('UiImagePreview exposes zoom controls and emits close', async () => {
    const wrapper = mount(UiImagePreview, {
      props: {
        src: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',
        alt: 'Sample',
        closeLabel: 'Close preview',
        defaultOpen: true,
      },
    });
    expect(wrapper.element.tagName).toBe('DIALOG');
    expect(wrapper.get('.ui-image-preview__zoom').text()).toBe('100%');

    await wrapper.get('[aria-label="Zoom in"]').trigger('click');
    expect(wrapper.get('.ui-image-preview__zoom').text()).toBe('150%');
    await wrapper.get('[aria-label="Reset zoom"]').trigger('click');
    expect(wrapper.get('.ui-image-preview__zoom').text()).toBe('100%');

    await wrapper.get('[aria-label="Close preview"]').trigger('click');
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
    expect(wrapper.attributes('open')).toBeUndefined();
  });
});
