import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import UiAppShell from '../components/layout/UiAppShell.vue';
import UiContainer from '../components/layout/UiContainer.vue';
import UiGrid from '../components/layout/UiGrid.vue';
import UiGridItem from '../components/layout/UiGridItem.vue';
import UiSplitPane from '../components/layout/UiSplitPane.vue';
import UiStack from '../components/layout/UiStack.vue';

describe('layout primitives', () => {
  it('UiGrid and UiGridItem emit responsive alignment, gaps, spans, and container scope markers', () => {
    const wrapper = mount({
      components: { UiContainer, UiGrid, UiGridItem },
      template: `
        <UiContainer query-scope>
          <UiGrid
            responsive-to="container"
            :columns="{ base: 1, md: 4 }"
            :row-gap="6"
            :column-gap="2"
            align="center"
            justify="start"
            flow="row-dense"
          >
            <UiGridItem :col-span="{ base: 'full', md: 2 }" :row-span="2" :col-start="{ md: 2 }">
              Featured
            </UiGridItem>
          </UiGrid>
        </UiContainer>
      `,
    });

    const grid = wrapper.get('.ui-layout-grid');
    expect(grid.attributes('data-nv-layout-responsive')).toBe('container');
    expect(grid.attributes('style')).toContain('--nv-layout-row-gap-base: var(--neoverse-space-6)');
    expect(grid.attributes('style')).toContain(
      '--nv-layout-column-gap-base: var(--neoverse-space-2)',
    );
    expect(grid.attributes('style')).toContain('--nv-layout-align-base: center');
    expect(grid.attributes('style')).toContain('--nv-layout-justify-base: start');
    expect(grid.attributes('style')).toContain('--nv-layout-flow: row dense');

    const item = wrapper.get('.ui-layout-grid-item');
    expect(item.attributes('style')).toContain('--nv-layout-col-start-base: 1');
    expect(item.attributes('style')).toContain('--nv-layout-col-end-base: -1');
    expect(item.attributes('style')).toContain('--nv-layout-col-start-md: 2');
    expect(item.attributes('style')).toContain('--nv-layout-col-end-md: span 2');
    expect(item.attributes('style')).toContain('--nv-layout-row-span-base: span 2');
  });

  it('UiStack encodes responsive align, justify, and wrap properties', () => {
    const wrapper = mount(UiStack, {
      props: {
        direction: { base: 'column', md: 'row' },
        align: 'center',
        justify: { base: 'start', md: 'between' },
        wrap: 'wrap',
      },
      slots: { default: '<span>A</span><span>B</span>' },
    });

    const style = wrapper.attributes('style') ?? '';
    expect(style).toContain('--nv-layout-direction-md: row');
    expect(style).toContain('--nv-layout-align-base: center');
    expect(style).toContain('--nv-layout-justify-md: space-between');
    expect(style).toContain('--nv-layout-wrap-base: wrap');
  });

  it('UiAppShell supports container queries and opt-in sticky header', () => {
    const wrapper = mount(UiAppShell, {
      props: { responsiveTo: 'container', stickyHeader: true },
      slots: {
        header: '<header>Top</header>',
        sidebar: '<nav>Nav</nav>',
        default: '<main>Body</main>',
      },
    });
    expect(wrapper.attributes('data-nv-layout-responsive')).toBe('container');
    expect(wrapper.attributes('data-nv-shell-sticky-header')).toBe('');
  });
});

describe('UiSplitPane', () => {
  it('supports keyboard stepping, bounds clamping, and Enter / double-click layout restore', async () => {
    const wrapper = mount(UiSplitPane, {
      props: {
        defaultSize: 40,
        minPrimary: 20,
        minSecondary: 25,
        step: 5,
        stackBelow: 'md',
        responsiveTo: 'container',
      },
      slots: { primary: '<p>Primary</p>', secondary: '<p>Secondary</p>' },
    });

    const separator = wrapper.get('[role="separator"]');
    expect(separator.attributes('aria-orientation')).toBe('vertical');
    expect(separator.attributes('aria-valuemin')).toBe('20');
    expect(separator.attributes('aria-valuemax')).toBe('75');
    expect(separator.attributes('aria-valuenow')).toBe('40');
    expect(wrapper.attributes('data-nv-split-stack-below')).toBe('md');
    expect(wrapper.attributes('data-nv-layout-responsive')).toBe('container');

    await separator.trigger('keydown', { key: 'ArrowRight' });
    expect(separator.attributes('aria-valuenow')).toBe('45');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([45]);

    await separator.trigger('keydown', { key: 'ArrowRight', shiftKey: true });
    expect(separator.attributes('aria-valuenow')).toBe('70');

    await separator.trigger('keydown', { key: 'End' });
    expect(separator.attributes('aria-valuenow')).toBe('75');

    await separator.trigger('keydown', { key: 'Home' });
    expect(separator.attributes('aria-valuenow')).toBe('20');

    await separator.trigger('keydown', { key: 'Enter' });
    expect(separator.attributes('aria-valuenow')).toBe('40');
    expect(wrapper.emitted('reset')?.at(-1)).toEqual([40]);

    await separator.trigger('keydown', { key: 'ArrowRight' });
    expect(separator.attributes('aria-valuenow')).toBe('45');
    await separator.trigger('dblclick');
    expect(separator.attributes('aria-valuenow')).toBe('40');
  });

  it('tracks pointer dragging and clamps within vertical bounds', async () => {
    const wrapper = mount(UiSplitPane, {
      props: { orientation: 'vertical', defaultSize: 50, minPrimary: 20, minSecondary: 20 },
      slots: { primary: '<div>Top</div>', secondary: '<div>Bottom</div>' },
    });

    vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 100,
      left: 0,
      top: 100,
      right: 400,
      bottom: 500,
      width: 400,
      height: 400,
      toJSON: () => ({}),
    });

    const separator = wrapper.get('[role="separator"]');
    expect(separator.attributes('aria-orientation')).toBe('horizontal');

    await separator.trigger('pointerdown', { pointerId: 1, button: 0, clientY: 220 });
    expect(wrapper.attributes('data-dragging')).toBe('true');
    expect(separator.attributes('aria-valuenow')).toBe('30');

    await separator.trigger('pointermove', { pointerId: 1, clientY: 490 });
    expect(separator.attributes('aria-valuenow')).toBe('80');

    await separator.trigger('pointerup', { pointerId: 1, clientY: 490 });
    expect(wrapper.attributes('data-dragging')).toBeUndefined();
  });

  it('ignores keyboard and pointer changes when disabled', async () => {
    const wrapper = mount(UiSplitPane, {
      props: { defaultSize: 50, disabled: true },
      slots: { primary: '<div>A</div>', secondary: '<div>B</div>' },
    });
    const separator = wrapper.get('[role="separator"]');
    expect(separator.attributes('tabindex')).toBe('-1');
    expect(separator.attributes('aria-disabled')).toBe('true');

    await separator.trigger('keydown', { key: 'ArrowRight' });
    expect(separator.attributes('aria-valuenow')).toBe('50');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });
});
