import { expect, test } from 'bun:test';
import { materials } from '@neoverse-ui/tokens';
import { act } from 'react';
import { renderToString } from 'react-dom/server';
import { UiButton } from '../../components/actions/button';
import { UiInput } from '../../components/forms/input';
import { UiSelect } from '../../components/forms/select';
import { UiContextMenu } from '../../components/overlays/context-menu';
import { UiDropdownMenu } from '../../components/overlays/dropdown-menu';
import { UiPopover } from '../../components/overlays/popover';
import { UiCard } from '../../components/surfaces/card';
import { UiControlSurface } from '../../components/surfaces/control-surface';
import { withBrowser } from '../browser.test-support';

test('overlay panel associations remain unique and unchanged through SSR hydration and interaction', async () => {
  const fixture = (
    <main>
      <UiPopover trigger="First" ariaLabel="First details">
        Body
      </UiPopover>
      <UiPopover trigger="Second" ariaLabel="Second details">
        Body
      </UiPopover>
      <UiDropdownMenu
        trigger="Actions"
        ariaLabel="Actions"
        items={[{ id: 'open', label: 'Open' }]}
      />
      <UiContextMenu
        open={false}
        ariaLabel="Context actions"
        entries={[{ id: 'copy', label: 'Copy' }]}
      />
    </main>
  );
  const trigger = 'button[aria-expanded]';
  await withBrowser(async ({ browser, container, hydrate }) => {
    const associations = () =>
      Array.from(container.querySelectorAll(trigger), (button) =>
        button.getAttribute('aria-controls'),
      );
    container.innerHTML = renderToString(fixture);
    const serverIds = associations();
    expect(container.querySelector('.ui-context-menu')).not.toBeNull();
    expect(serverIds).toHaveLength(3);
    for (const button of container.querySelectorAll(trigger)) {
      expect(button.hasAttribute('data-neoverse-size-motion')).toBe(true);
    }
    expect(serverIds.every(Boolean)).toBe(true);
    expect(new Set(serverIds).size).toBe(3);
    for (const id of serverIds) {
      expect(container.querySelectorAll(`[id="${id}"]`)).toHaveLength(1);
    }
    await hydrate(fixture);
    expect(container.querySelector('.ui-context-menu')).toBeNull();
    expect(browser.document.body.querySelectorAll('.ui-context-menu')).toHaveLength(1);
    expect(associations()).toEqual(serverIds);
    await act(() => container.querySelector('button')?.click());
    expect(container.querySelector('button')?.getAttribute('aria-expanded')).toBe('true');
    expect(associations()).toEqual(serverIds);
  });
});

test('React controls hydrate without mismatch across Solid, Frosted and Aurora Glass scopes', async () => {
  for (const material of materials) {
    let clicks = 0;
    const fixture = (
      <UiCard as="article">
        <UiControlSurface as="nav" aria-label="Tools">
          <UiButton onClick={() => (clicks += 1)}>Apply</UiButton>
        </UiControlSurface>
        <UiInput defaultValue="Neoverse" aria-label="Name" />
        <UiSelect
          defaultValue="a"
          aria-label="Mode"
          options={[
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' },
          ]}
        />
      </UiCard>
    );
    await withBrowser(async ({ browser, container, hydrate }) => {
      container.innerHTML = renderToString(fixture);
      const button = container.querySelector('button');
      const input = container.querySelector('input');
      const surfaces = Array.from(container.querySelectorAll('[data-surface="auto"]'));
      expect(
        button?.matches(
          'article[data-surface="auto"] nav[data-surface="auto"] button[data-surface="auto"]',
        ),
      ).toBe(true);
      const scope = material === 'solid' ? browser.document.documentElement : container;
      scope.dataset.neoverseMaterial = material;
      await hydrate(fixture);
      expect(container.querySelector('button')).toBe(button);
      expect(container.querySelector('input')).toBe(input);
      expect(Array.from(container.querySelectorAll('[data-surface="auto"]'))).toEqual(surfaces);
      await act(() => button?.click());
      expect(clicks).toBe(1);
    });
  }
});
