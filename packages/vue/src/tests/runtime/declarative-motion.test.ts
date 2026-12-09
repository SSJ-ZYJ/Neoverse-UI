import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { useScopedLayoutReflow } from '../../components/motion/scoped-layout-reflow';
import {
  sharedElementAttrs,
  useSharedElementTransition,
} from '../../components/motion/shared-element-transition';
import UiCollapse from '../../components/motion/UiCollapse.vue';
import UiReveal from '../../components/motion/UiReveal.vue';
import UiStagger from '../../components/motion/UiStagger.vue';

describe('declarative motion (Vue)', () => {
  it('UiReveal and UiStagger keep content accessible in SSR without hiding markup', async () => {
    const html = await renderToString(
      h(
        defineComponent({
          components: { UiReveal, UiStagger },
          template: `
          <UiReveal as="section" variant="rise">
            <p>Readable body text</p>
            <UiStagger as="ul" trigger="visible">
              <li>First</li>
              <li>Second</li>
            </UiStagger>
          </UiReveal>
        `,
        }),
      ),
    );

    expect(html).toContain('Readable body text');
    expect(html).not.toContain('data-neoverse-reveal="pending"');
    expect(html).not.toContain('opacity:0');
    expect(html).not.toContain('hidden');
  });

  it('UiReveal attaches scroll reveal on mount and cleans up on unmount', () => {
    const wrapper = mount(UiReveal, {
      props: { as: 'section', variant: 'slide-start', fade: false, delay: 40, disabled: false },
      slots: { default: '<p>Reveal body</p>' },
    });

    expect(wrapper.element.tagName).toBe('SECTION');
    expect(wrapper.attributes('data-neoverse-motion')).toBe('slide-start');
    expect(wrapper.attributes('data-neoverse-reveal-fade')).toBe('false');
    expect(wrapper.attributes('data-neoverse-reveal')).toBe('pending');
    (wrapper.vm as unknown as { reveal(): void }).reveal();
    expect(wrapper.attributes('data-neoverse-reveal')).toBe('entering');
    wrapper.unmount();
  });

  it('UiStagger applies sequential delays to direct children and cleans up on unmount', () => {
    const wrapper = mount(UiStagger, {
      props: { as: 'ul', variant: 'pop', step: 35, max: 4 },
      slots: { default: '<li>One</li><li>Two</li><li>Three</li>' },
    });

    const items = wrapper.findAll('li');
    expect(items).toHaveLength(3);
    expect(items[0]?.attributes('data-neoverse-motion')).toBe('pop');
    expect(items[1]?.attributes('style')).toContain('--neoverse-motion-enter-delay: 35ms');
    expect(items[2]?.attributes('style')).toContain('--neoverse-motion-enter-delay: 70ms');
    wrapper.unmount();
  });

  it('UiCollapse syncs closed/open accessibility guards cleanly and handles SSR', async () => {
    const ssrClosed = await renderToString(
      h(
        defineComponent({
          components: { UiCollapse },
          template: '<UiCollapse :open="false"><p>Hidden panel</p></UiCollapse>',
        }),
      ),
    );
    expect(ssrClosed).toContain('hidden');
    expect(ssrClosed).toContain('aria-hidden="true"');

    const wrapper = mount(UiCollapse, {
      props: { open: false, animate: false },
      slots: { default: '<p>Expandable detail</p>' },
    });
    expect((wrapper.element as HTMLElement).hidden).toBe(true);
    expect(wrapper.attributes('aria-hidden')).toBe('true');

    await wrapper.setProps({ open: true });
    expect((wrapper.element as HTMLElement).hidden).toBe(false);
    expect(wrapper.attributes('aria-hidden')).toBeUndefined();

    await wrapper.setProps({ open: false });
    expect((wrapper.element as HTMLElement).hidden).toBe(true);
    wrapper.unmount();
  });

  it('useScopedLayoutReflow and useSharedElementTransition run updates safely and clean up', async () => {
    const moved = ref(false);
    const activeCard = ref<string | null>(null);
    const spy = vi.fn();

    const Host = defineComponent({
      setup() {
        const container = ref<HTMLElement | null>(null);
        const reflow = useScopedLayoutReflow(container);
        const morph = useSharedElementTransition(container);
        return {
          container,
          moved,
          activeCard,
          sharedAttrs: sharedElementAttrs('work-1'),
          async triggerReflow() {
            await reflow.run(() => {
              moved.value = !moved.value;
              spy();
            });
          },
          async triggerMorph() {
            await morph.transition('work-1', () => {
              activeCard.value = 'work-1';
            });
          },
        };
      },
      template: `
        <div ref="container">
          <div data-neoverse-layout-item v-bind="sharedAttrs">{{ moved ? 'B' : 'A' }}</div>
          <button data-reflow @click="triggerReflow">Reflow</button>
          <button data-morph @click="triggerMorph">Morph</button>
        </div>
      `,
    });

    const wrapper = mount(Host);
    expect(wrapper.get('[data-neoverse-layout-item]').attributes('data-neoverse-page-morph')).toBe(
      'work-1',
    );
    await wrapper.get('[data-reflow]').trigger('click');
    expect(moved.value).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);

    await wrapper.get('[data-morph]').trigger('click');
    expect(activeCard.value).toBe('work-1');
    wrapper.unmount();
  });
});
