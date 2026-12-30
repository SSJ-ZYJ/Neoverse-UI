import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { useLayoutWidthMotion } from '../../components/motion/layout-width-motion';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

function mountLabel() {
  const locale = ref('zh');
  const wrapper = mount(
    {
      setup() {
        const root = ref<HTMLElement>();
        useLayoutWidthMotion({ root, targets: 'span', trigger: locale });
        return () => h('div', { ref: root }, [h('span', locale.value)]);
      },
    },
    { attachTo: document.body },
  );

  const box = wrapper.get('span').element;
  const cancel = vi.fn();
  const animate = vi.fn(() => ({ finished: new Promise<void>(() => undefined), cancel }));
  Object.defineProperties(box, {
    animate: { value: animate },
    getClientRects: { value: () => [new DOMRect(0, 0, 100, 20)] },
  });
  const computed = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
    if (element !== box) return computed(element, pseudo);
    // Only the patched DOM, not the reactive trigger, has the new width.
    return {
      width: box.textContent === 'zh' ? '100px' : '160px',
      getPropertyValue: (name: string) => {
        if (name === '--neoverse-motion-spatial-duration') return '420ms';
        if (name === '--neoverse-motion-spatial-easing') return 'ease-out';
        return '';
      },
    } as CSSStyleDeclaration;
  });
  return { wrapper, locale, animate, cancel };
}

describe('useLayoutWidthMotion', () => {
  it('samples before the update and animates only a changed width on the spatial role', async () => {
    const { wrapper, locale, animate } = mountLabel();
    await nextTick();
    expect(animate).not.toHaveBeenCalled();
    locale.value = 'en';
    await nextTick();
    await nextTick();
    expect(animate).toHaveBeenCalledOnce();
    expect(animate).toHaveBeenCalledWith(
      [{ width: '100px' }, { width: '160px' }],
      expect.objectContaining({ duration: 420, easing: 'ease-out', fill: 'both' }),
    );
    wrapper.unmount();
  });

  it.each(['resize', 'unmount'])('stops the running animation on %s', async (event) => {
    const { wrapper, locale, cancel } = mountLabel();
    locale.value = 'en';
    await nextTick();
    await nextTick();
    if (event === 'resize') window.dispatchEvent(new Event('resize'));
    else wrapper.unmount();
    expect(cancel).toHaveBeenCalled();
    if (event === 'resize') wrapper.unmount();
  });
});
