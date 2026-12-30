import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { UiCard, UiSurface } from '../../index';

it('allows size motion on visible surfaces and explicit overrides on cards and bare surfaces', () => {
  const marker = 'data-neoverse-size-motion';
  const wrapper = mount({
    components: { UiCard, UiSurface },
    template: `
      <main>
        <UiCard />
        <UiCard :data-neoverse-size-motion="undefined" />
        <UiSurface />
        <UiSurface surface="auto" />
        <UiSurface surface="none" data-neoverse-size-motion />
        <UiSurface surface="auto" :data-neoverse-size-motion="undefined" />
      </main>`,
  });
  const [card, staticCard, bare, visible, optedIn, optedOut] = wrapper.get('main').element.children;
  expect(card?.getAttribute(marker)).toBe('');
  expect(staticCard?.getAttribute(marker)).toBeNull();
  expect(bare?.getAttribute(marker)).toBeNull();
  expect(visible?.getAttribute(marker)).toBe('');
  expect(optedIn?.getAttribute(marker)).toBe('');
  expect(optedOut?.getAttribute(marker)).toBeNull();
  wrapper.unmount();
});
