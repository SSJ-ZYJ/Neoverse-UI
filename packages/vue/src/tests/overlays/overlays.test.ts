import { DOMWrapper, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import UiContextMenu from '../../components/overlays/UiContextMenu.vue';
import UiDropdownMenu from '../../components/overlays/UiDropdownMenu.vue';
import UiPopover from '../../components/overlays/UiPopover.vue';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Overlay primitives', () => {
  const controlled = { open: true, disabled: true, ariaLabel: 'Details' };
  for (const [name, render] of [
    [
      'Popover',
      () =>
        mount(UiPopover, {
          props: controlled,
          slots: { trigger: 'Details', default: '<p>Body</p>' },
        }),
    ],
    [
      'DropdownMenu',
      () =>
        mount(UiDropdownMenu, {
          props: { ...controlled, items: [{ id: 'open', label: 'Open' }] },
          slots: { trigger: 'Details' },
        }),
    ],
  ] as const) {
    it(`restores controlled ${name} open intent only while enabled`, async () => {
      const wrapper = render();
      await nextTick();
      const trigger = wrapper.get('[aria-expanded]');
      expect(trigger.attributes('aria-expanded')).toBe('false');
      await wrapper.setProps({ disabled: false });
      await nextTick();
      expect(trigger.attributes('aria-expanded')).toBe('true');
      expect(wrapper.find('.ui-overlay-panel--fallback-open').exists()).toBe(true);
      await wrapper.setProps({ disabled: true });
      await nextTick();
      expect(trigger.attributes('aria-expanded')).toBe('false');
      wrapper.unmount();
    });
  }

  it('keeps a controlled Popover open when the parent rejects an Escape request', async () => {
    const wrapper = mount(UiPopover, {
      attachTo: document.body,
      props: { open: true, ariaLabel: 'Controlled details' },
      slots: { trigger: 'Details', default: '<p>Body</p>' },
    });
    await nextTick();
    const panel = wrapper.get('.ui-popover__content');
    expect(panel.classes()).toContain('ui-overlay-panel--fallback-open');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();
    await nextTick();
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
    expect(panel.classes()).toContain('ui-overlay-panel--fallback-open');
    expect(wrapper.get('button').attributes('aria-expanded')).toBe('true');
    wrapper.unmount();
  });

  it('renders Popover with the shared trigger, top-layer panel, and dialog semantics', async () => {
    const wrapper = mount(UiPopover, {
      props: { ariaLabel: 'Details' },
      slots: { trigger: 'Open details', default: '<p>Overlay body</p>' },
    });

    const trigger = wrapper.get('.ui-popover__trigger');
    const panel = wrapper.get('.ui-popover__content');
    expect(trigger.attributes('type')).toBe('button');
    expect(trigger.attributes('aria-expanded')).toBe('false');
    expect(panel.attributes()).toMatchObject({
      popover: 'auto',
      role: 'dialog',
      'aria-label': 'Details',
    });

    expect(trigger.classes()).toContain('ui-button--secondary');
    await wrapper.setProps({ triggerVariant: 'ghost' });
    expect(trigger.classes()).toContain('ui-button--ghost');
    expect(trigger.classes()).not.toContain('ui-button--secondary');
    wrapper.unmount();
  });

  it('renders a context menu with menu roles, separators, headings and checkable rows', () => {
    const wrapper = mount(UiContextMenu, {
      props: {
        open: false,
        ariaLabel: 'Page actions',
        entries: [
          { type: 'heading', id: 'edit', label: 'Edit' },
          { id: 'copy', label: 'Copy', shortcut: 'Ctrl+C' },
          { type: 'separator', id: 'sep-1' },
          { id: 'delete', label: 'Delete', tone: 'danger', disabled: true },
          { id: 'dark', label: 'Dark', group: 'theme', selection: 'single', checked: true },
        ],
      },
    });

    const panel = wrapper.get('.ui-context-menu');
    expect(panel.attributes()).toMatchObject({
      popover: 'manual',
      role: 'menu',
      'aria-label': 'Page actions',
    });
    expect(wrapper.get('.ui-context-menu__heading').text()).toBe('Edit');
    expect(wrapper.get('.ui-context-menu__separator').element.tagName).toBe('HR');

    const items = wrapper.findAll('.ui-context-menu__item');
    expect(items).toHaveLength(3);
    expect(items[0]?.attributes('role')).toBe('menuitem');
    expect(items[0]?.get('.ui-context-menu__shortcut').text()).toBe('Ctrl+C');
    expect(items[1]?.attributes('disabled')).toBeDefined();
    expect(items[1]?.attributes('data-tone')).toBe('danger');
    expect(items[2]?.attributes('role')).toBe('menuitemradio');
    expect(items[2]?.attributes('aria-checked')).toBe('true');
    wrapper.unmount();
  });

  const context = {
    open: true,
    ariaLabel: 'Page actions',
    point: { x: 240, y: 160 },
    entries: [{ id: 'copy', label: 'Copy' }],
  };

  it('opens a submenu popover beside the panel and keeps the parent rows visible', async () => {
    const wrapper = mount(UiContextMenu, {
      attachTo: document.body,
      props: {
        ...context,
        autoFocus: true,
        viewportInsets: { bottom: 96 },
        entries: [
          ...context.entries,
          {
            id: 'theme',
            label: 'Theme',
            children: [
              { id: 'theme:light', label: 'Light', selection: 'single', checked: true },
              { id: 'theme:dark', label: 'Dark', selection: 'single', checked: false },
            ],
          },
        ],
      },
    });
    await nextTick();
    await nextTick();

    const panel = new DOMWrapper(document.body).get('.ui-context-menu');
    const rows = () => panel.findAll('.ui-context-menu__item');
    expect(rows()).toHaveLength(2);
    expect(document.activeElement).toBe(rows()[0]?.element);
    const opener = rows()[1];
    expect(opener?.attributes('aria-haspopup')).toBe('menu');
    expect(opener?.attributes('aria-expanded')).toBe('false');

    await opener?.trigger('click');
    await nextTick();
    await nextTick();

    const submenu = new DOMWrapper(document.body).get('.ui-context-menu__submenu');
    expect(submenu.attributes()).toMatchObject({ popover: 'manual', role: 'menu' });
    expect(submenu.element.parentElement).toBe(document.body);
    expect(rows()).toHaveLength(2);
    expect(opener?.attributes('aria-expanded')).toBe('true');
    expect(opener?.attributes('aria-controls')).toBe(submenu.element.id);
    const childRows = submenu.findAll('[role="menuitemradio"]');
    expect(childRows).toHaveLength(2);
    expect(childRows[0]?.attributes('aria-checked')).toBe('true');

    for (const row of [rows()[0]?.element, childRows[0]?.element]) {
      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 });
      expect(row?.dispatchEvent(event)).toBe(false);
    }
    expect(wrapper.emitted('select')).toBeUndefined();
    expect(wrapper.emitted('update:open')).toBeUndefined();

    await childRows[1]?.trigger('click');
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ id: 'theme:dark' });
    wrapper.unmount();
  });

  it('a non-focusing peer replaces a menu without returning focus to the old owner', async () => {
    const owner = document.createElement('button');
    document.body.append(owner);
    const restore = vi.fn();
    owner.addEventListener('focus', restore);
    const props = { ...context, autoFocus: false };
    const first = mount(UiContextMenu, {
      attachTo: document.body,
      props: { ...props, focusReturn: owner },
    });
    await nextTick();
    const row = first.get<HTMLButtonElement>('[role="menuitem"]').element;
    row.focus();
    expect(document.activeElement).toBe(row);

    const peer = mount(UiContextMenu, { attachTo: document.body, props });
    await nextTick();
    try {
      expect(first.emitted('update:open')).toEqual([[false]]);
      expect(document.activeElement).not.toBe(row);
      expect(restore).not.toHaveBeenCalled();
      expect(peer.emitted('update:open')).toBeUndefined();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      expect(peer.emitted('update:open')).toEqual([[false]]);
      expect(first.emitted('update:open')).toEqual([[false]]);
    } finally {
      peer.unmount();
      first.unmount();
    }
  });

  it('opens a context menu at its pointer anchor and requests dismissal on Escape', async () => {
    const wrapper = mount(UiContextMenu, { attachTo: document.body, props: context });
    await nextTick();
    await nextTick();
    const panel = wrapper.get<HTMLElement>('.ui-context-menu');
    expect(panel.classes()).toContain('ui-overlay-panel--fallback-open');
    expect(panel.attributes('data-neoverse-overlay-side')).toBe('bottom');
    expect(Number.parseFloat(panel.element.style.getPropertyValue('--neoverse-overlay-left'))).toBe(
      240,
    );

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it('emits the selected context menu item and closes on selection', async () => {
    const wrapper = mount(UiContextMenu, { attachTo: document.body, props: context });
    await nextTick();
    await nextTick();
    await wrapper.get('[role="menuitem"]').trigger('click');
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ id: 'copy' });
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it('renders labelled DropdownMenu actions with shortcuts and checkable rows', () => {
    const wrapper = mount(UiDropdownMenu, {
      props: {
        ariaLabel: 'Actions',
        triggerSize: 'sm',
        triggerVariant: 'ghost',
        items: [
          { id: 'grid', label: 'Show grid', checked: true, shortcut: '⌘G' },
          { id: 'open', label: 'Open' },
          { id: 'archive', label: 'Archive', tone: 'danger', disabled: true },
        ],
      },
      slots: { trigger: 'Commands' },
    });
    const trigger = wrapper.get('.ui-dropdown-menu__trigger');
    expect(trigger.attributes('aria-haspopup')).toBe('menu');
    expect(trigger.classes()).toContain('ui-button--sm');
    expect(trigger.classes()).toContain('ui-button--ghost');
    const panel = wrapper.get('[role="menu"]');
    expect(panel.attributes()).toMatchObject({ popover: 'auto', 'aria-label': 'Actions' });
    const checkbox = panel.get('[role="menuitemcheckbox"]');
    expect(checkbox.attributes('aria-checked')).toBe('true');
    expect(checkbox.text()).toContain('⌘G');
    const items = panel.findAll('[role="menuitem"]');
    expect(items[0]?.text()).toContain('Open');
    expect(items[1]?.attributes('disabled')).toBeDefined();
    expect(items[1]?.attributes('data-tone')).toBe('danger');
    wrapper.unmount();
  });
});
