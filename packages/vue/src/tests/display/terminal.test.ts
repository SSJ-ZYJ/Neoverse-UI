import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import UiTerminalEcho from '../../components/terminal/UiTerminalEcho.vue';
import UiTerminalLine from '../../components/terminal/UiTerminalLine.vue';
import UiTerminalPrompt from '../../components/terminal/UiTerminalPrompt.vue';
import UiTerminalSurface from '../../components/terminal/UiTerminalSurface.vue';
import UiTerminalTranscript from '../../components/terminal/UiTerminalTranscript.vue';

describe('Terminal composition', () => {
  it('reuses an automatic panel surface and exposes accessible header/action slots', () => {
    const wrapper = mount(UiTerminalSurface, {
      props: { title: 'Session', density: 'expanded' },
      slots: {
        status: 'Connected',
        actions: '<button>Close</button>',
        default: 'Ready',
      },
    });
    expect(wrapper.classes()).toContain('material-role-panel');
    expect(wrapper.attributes('aria-label')).toBe('Session');
    expect(wrapper.attributes('data-density')).toBe('expanded');
    expect(wrapper.get('.ui-terminal-surface__title').text()).toBe('Session');
    expect(wrapper.get('.ui-terminal-surface__status').text()).toBe('Connected');
    expect(wrapper.get('[role="toolbar"] button').text()).toBe('Close');
    expect(wrapper.get('[role="toolbar"]').attributes('aria-label')).toBe('Session actions');
    expect(wrapper.get('.ui-terminal-surface__body').text()).toBe('Ready');
  });

  it('replaces only header contents with interactive consumer controls', async () => {
    const close = vi.fn();
    const wrapper = mount(UiTerminalSurface, {
      props: { title: 'Fallback title', ariaLabel: 'Workspace console' },
      slots: {
        header: () => h('button', { onClick: close }, 'Close window'),
        status: 'Fallback status',
        actions: '<button>Fallback action</button>',
        default: 'Ready',
      },
    });
    expect(wrapper.element.tagName).toBe('SECTION');
    expect(wrapper.attributes('aria-label')).toBe('Workspace console');
    expect(wrapper.find('[role="toolbar"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('Fallback');
    expect(wrapper.get('.ui-terminal-surface__body').text()).toBe('Ready');
    await wrapper.get('header button').trigger('click');
    expect(close).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('renders user-provided output as text and exposes preformatted line semantics', () => {
    const payload = '<img src=x onerror=alert(1)>';
    const wrapper = mount(UiTerminalLine, {
      props: { kind: 'command', tone: 'error', preformatted: true, text: payload },
    });
    expect(wrapper.text()).toBe(payload);
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.attributes('data-kind')).toBe('command');
    expect(wrapper.attributes('data-preformatted')).toBe('true');
    expect(wrapper.attributes('data-tone')).toBe('error');
  });

  it('labels the native prompt and emits typed and composed commands', async () => {
    const wrapper = mount(UiTerminalPrompt, { props: { label: 'Command', modelValue: '' } });
    const input = wrapper.get('input');
    expect(input.attributes('aria-label')).toBe('Command');
    expect(wrapper.get('label').attributes('for')).toBe(input.attributes('id'));

    await input.setValue('echo hello');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['echo hello']);
    await input.trigger('compositionstart');
    input.element.value = '你好';
    await input.trigger('input');
    await input.trigger('compositionend');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['你好']);
  });

  it('exposes each prompt editor independently and clears it on unmount', async () => {
    const first = ref<InstanceType<typeof UiTerminalPrompt> | null>(null);
    const second = ref<InstanceType<typeof UiTerminalPrompt> | null>(null);
    const command = ref('cx');
    const wrapper = mount(
      {
        render: () => [
          h(UiTerminalPrompt, { ref: first, label: 'First', modelValue: 'echo' }),
          h(UiTerminalPrompt, {
            ref: second,
            label: 'Second',
            modelValue: command.value,
            suggestion: 'clear',
            'onUpdate:modelValue': (text: string) => {
              command.value = text;
            },
          }),
        ],
      },
      { attachTo: document.body },
    );
    const prompt = second.value;
    if (!prompt?.inputElement) throw new Error('Missing second editor');
    const editor = prompt.inputElement;
    prompt.focus();
    expect(document.activeElement).toBe(editor);
    editor.setRangeText('l', 1, 2, 'end');
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(command.value).toBe('cl');
    expect([editor.selectionStart, editor.selectionEnd]).toEqual([2, 2]);
    expect(wrapper.get('.ui-terminal-prompt__ghost-suffix').text()).toBe('ear');
    expect(first.value?.inputElement?.value).toBe('echo');
    wrapper.unmount();
    expect(prompt.inputElement).toBeNull();
  });

  it('keeps native password, readonly and error states', () => {
    const wrapper = mount(UiTerminalPrompt, {
      props: {
        label: 'Secret token',
        modelValue: 'example',
        type: 'password',
        readonly: true,
        error: true,
      },
      attrs: { autocomplete: 'current-password', spellcheck: 'true' },
    });
    const input = wrapper.get('input');
    expect(input.attributes()).toMatchObject({
      type: 'password',
      autocomplete: 'current-password',
      spellcheck: 'true',
      'aria-invalid': 'true',
    });
    expect(input.element.readOnly).toBe(true);
    expect(wrapper.attributes('data-error')).toBe('true');
    wrapper.unmount();
  });

  it('tracks the native selection and hides completion during IME, masking and blur', async () => {
    const wrapper = mount(UiTerminalPrompt, {
      props: { label: 'Command', modelValue: 'cl', suggestion: 'clear' },
    });
    const input = wrapper.get('input');
    const caret = '.ui-terminal-prompt__caret';
    const ghost = '.ui-terminal-prompt__ghost';
    const expectNative = () => {
      expect(wrapper.attributes('data-caret')).toBe('native');
      expect(wrapper.find(`${caret}, ${ghost}`).exists()).toBe(false);
    };
    input.element.setSelectionRange(2, 2);
    await input.trigger('focus');
    expect(wrapper.attributes('data-caret')).toBe('overlay');
    expect(wrapper.get(`${caret}-prefix`).text()).toBe('cl');
    expect(wrapper.get(`${ghost}-suffix`).text()).toBe('ear');
    expect(input.element.value).toBe('cl');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    input.element.scrollLeft = 12;
    await input.trigger('scroll');
    for (const selector of [caret, ghost]) {
      const layer = wrapper.get(selector);
      expect(layer.attributes('aria-hidden')).toBe('true');
      expect(layer.get('span').attributes('style')).toContain('translateX(-12px)');
    }

    input.element.setSelectionRange(1, 1);
    await input.trigger('select');
    expect(wrapper.get(`${caret}-prefix`).text()).toBe('c');
    expect(wrapper.find(ghost).exists()).toBe(false);
    input.element.setSelectionRange(0, 1);
    await input.trigger('select');
    expectNative();
    input.element.setSelectionRange(2, 2);
    await input.trigger('select');
    await input.trigger('compositionstart');
    expectNative();
    await input.trigger('compositionend');
    expect(wrapper.attributes('data-caret')).toBe('overlay');
    expect(wrapper.find(ghost).exists()).toBe(true);

    await input.trigger('blur');
    expectNative();
    await input.trigger('focus');
    await wrapper.setProps({ suggestion: 'different' });
    expect(wrapper.find(ghost).exists()).toBe(false);
    await wrapper.setProps({ suggestion: 'clear', type: 'password' });
    expect(wrapper.get(caret).text()).toMatch(/^[\u2022\u25cf]+$/);
    expect(wrapper.find(ghost).exists()).toBe(false);
    expect(input.element.value).toBe('cl');
    await wrapper.setProps({ type: 'text', disabled: true });
    expectNative();
    await wrapper.setProps({ disabled: false, readonly: true });
    expectNative();
    wrapper.unmount();
  });

  it('holds the caret solid while typing and resumes the breath after a pause', async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mount(UiTerminalPrompt, { props: { label: 'Command', modelValue: 'cl' } });
      const input = wrapper.get('input');
      input.element.setSelectionRange(2, 2);
      await input.trigger('focus');
      const caret = wrapper.get('.ui-terminal-prompt__caret');
      expect(caret.classes()).not.toContain('ui-terminal-prompt__caret--holding');
      await input.trigger('input');
      expect(caret.classes()).toContain('ui-terminal-prompt__caret--holding');
      vi.advanceTimersByTime(700);
      await nextTick();
      expect(caret.classes()).not.toContain('ui-terminal-prompt__caret--holding');
    } finally {
      vi.useRealTimers();
    }
  });

  it('pauses completion without replacing a focused editor while a command runs', async () => {
    const wrapper = mount(UiTerminalPrompt, {
      attachTo: document.body,
      props: { label: 'Command', modelValue: 'c', suggestion: 'clear' },
      attrs: { 'aria-describedby': 'status' },
    });
    const input = wrapper.get('input');
    input.element.setSelectionRange(1, 1);
    input.element.focus();
    await wrapper.setProps({ busy: true, label: 'Running command' });
    expect(document.activeElement).toBe(input.element);
    expect(input.element.readOnly).toBe(true);
    expect(input.attributes('aria-label')).toBe('Running command');
    expect(input.attributes('aria-describedby')).toBe('status');
    expect(input.attributes('aria-busy')).toBe('true');
    expect(wrapper.get('.ui-terminal-prompt__busy').attributes('aria-hidden')).toBe('true');
    expect(wrapper.find('.ui-terminal-prompt__ghost').exists()).toBe(false);
    expect(wrapper.find('.ui-terminal-prompt__caret').exists()).toBe(false);
    await wrapper.setProps({ busy: false });
    expect(document.activeElement).toBe(input.element);
    expect(input.element.readOnly).toBe(false);
    expect(wrapper.get('.ui-terminal-prompt__ghost-suffix').text()).toBe('lear');
    await wrapper.setProps({ readonly: true });
    expect(input.attributes('aria-busy')).toBeUndefined();
    expect(wrapper.find('.ui-terminal-prompt__busy').exists()).toBe(false);
    wrapper.unmount();
  });

  it('echoes recorded commands as selectable plain text without an editor or empty chrome', async () => {
    const payload = '<img src=x onerror=alert(1)>';
    const wrapper = mount(UiTerminalEcho, {
      props: {
        text: payload,
        segments: [
          { id: 'host', label: 'visitor@xca', tone: 'host' },
          { id: 'path', label: '~', tone: 'path' },
        ],
      },
    });
    expect(wrapper.find('input').exists()).toBe(false);
    expect(wrapper.attributes('data-readonly')).toBe('true');
    expect(wrapper.get('.ui-terminal-echo__text').text()).toBe(payload);
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.get('.ui-terminal-prompt__symbol').text()).toBe('❯');
    await wrapper.setProps({ segments: [], text: 'echo 你好\n  next' });
    expect(wrapper.find('.ui-terminal-prompt__context').exists()).toBe(false);
    expect(wrapper.get('.ui-terminal-echo__text').element.textContent).toBe('echo 你好\n  next');
    expect(wrapper.find('input, button, [tabindex], label').exists()).toBe(false);
  });

  it('shares the scoped segment slot between the prompt and error echo', () => {
    const segments = [
      { id: 'path', label: '~/docs', tone: 'path' },
      { id: 'time', label: '12:32', tone: 'time' },
    ] as const;
    const slots = {
      segment: ({ segment }: { segment: { label: string } }) => h('strong', segment.label),
    };
    const prompt = mount(UiTerminalPrompt, { props: { label: 'Command', segments }, slots });
    const echo = mount(UiTerminalEcho, { props: { text: 'open', error: true, segments }, slots });
    expect(echo.attributes('data-error')).toBe('true');
    for (const wrapper of [prompt, echo]) {
      expect(wrapper.findAll('strong').map((item) => item.text())).toEqual(['~/docs', '12:32']);
      expect(wrapper.get('.ui-terminal-prompt__segment').attributes('data-tone')).toBe('path');
      wrapper.unmount();
    }
  });

  it('exposes an accessible native scroll region and cleans observers on unmount', async () => {
    const lines = ref(['first']);
    const wrapper = mount(UiTerminalTranscript, {
      attachTo: document.body,
      props: { label: 'Build log', live: 'polite' },
      slots: { default: () => lines.value.map((line) => h('p', { key: line }, line)) },
    });
    expect(wrapper.find('section').exists()).toBe(true);
    expect(wrapper.get('[role="log"]').attributes('aria-live')).toBe('polite');
    expect(wrapper.attributes('aria-label')).toBe('Build log');
    const host = wrapper.element.parentElement;
    const railSelector = '[data-scrollbar-scope="container"]';
    expect(host?.querySelectorAll(railSelector)).toHaveLength(2);
    lines.value.push('second');
    await nextTick();
    expect(wrapper.text()).toContain('second');
    wrapper.unmount();
    expect(host?.querySelectorAll(railSelector)).toHaveLength(0);
  });
});
