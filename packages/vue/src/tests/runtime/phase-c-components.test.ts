import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import UiCarousel from '../../components/display/UiCarousel.vue';
import UiFileUpload from '../../components/forms/UiFileUpload.vue';
import UiTree from '../../components/navigation/UiTree.vue';
import type { CarouselItem, FileUploadItem, TreeNode } from '../../types/expansion';

const treeItems: readonly TreeNode[] = [
  {
    id: 'packages',
    label: 'packages',
    children: [
      { id: 'tokens', label: 'tokens', description: 'CSS variables' },
      { id: 'vue', label: 'vue' },
    ],
  },
  { id: 'docs', label: 'docs', children: [{ id: 'arch', label: 'architecture.md' }] },
];

const carouselItems: readonly CarouselItem[] = [
  { id: 's1', label: 'Aurora Glass', caption: 'Adaptive translucency' },
  { id: 's2', label: 'Frosted', caption: 'Native backdrop blur' },
  { id: 's3', label: 'Solid', caption: 'Opaque semantic surface' },
];

describe('Phase C expansion components (Vue)', () => {
  it('UiTree renders SSR tree semantics and handles expand, select, and keyboard navigation', async () => {
    const html = await renderToString(
      h(UiTree, {
        items: treeItems,
        defaultExpandedIds: ['packages'],
        defaultSelectedIds: ['tokens'],
        ariaLabel: 'Workspace tree',
      }),
    );
    expect(html).toContain('role="tree"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('tokens');

    const wrapper = mount(UiTree, {
      props: {
        items: treeItems,
        selectionMode: 'multiple',
        showLines: true,
        ariaLabel: 'Workspace tree',
      },
      attachTo: document.body,
    });

    const packagesItem = wrapper.find('[data-tree-id="packages"]');
    expect(packagesItem.attributes('aria-expanded')).toBe('false');
    await packagesItem.trigger('keydown', { key: 'ArrowRight' });
    expect(packagesItem.attributes('aria-expanded')).toBe('true');
    expect(wrapper.find('[data-tree-id="tokens"]').exists()).toBe(true);

    await wrapper.find('[data-tree-id="tokens"] .ui-tree__row').trigger('click');
    await wrapper.find('[data-tree-id="vue"] .ui-tree__row').trigger('click');
    expect(wrapper.emitted('update:selectedIds')?.at(-1)?.[0]).toEqual(['tokens', 'vue']);

    await packagesItem.trigger('keydown', { key: '*' });
    expect(wrapper.find('[data-tree-id="docs"]').attributes('aria-expanded')).toBe('true');

    await packagesItem.trigger('keydown', { key: 'ArrowLeft' });
    expect(packagesItem.attributes('aria-expanded')).toBe('false');
    wrapper.unmount();
  });

  it('UiCarousel renders SSR slides and navigates via controls, indicators, and keyboard', async () => {
    const html = await renderToString(
      h(UiCarousel, { items: carouselItems, ariaLabel: 'Material showcase' }),
    );
    expect(html).toContain('aria-roledescription="carousel"');
    expect(html).toContain('Aurora Glass');

    const wrapper = mount(UiCarousel, {
      props: { items: carouselItems, loop: true, ariaLabel: 'Material showcase' },
    });

    const nextButton = wrapper.find('button[aria-label="Next slide"]');
    const prevButton = wrapper.find('button[aria-label="Previous slide"]');
    await nextButton.trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([1]);

    await wrapper.find('.ui-carousel__viewport').trigger('keydown', { key: 'End' });
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([2]);

    await nextButton.trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([0]);

    await prevButton.trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([2]);

    await wrapper.findAll('.ui-carousel__dot')[1]?.trigger('click');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([1]);
    wrapper.unmount();
  });

  it('UiFileUpload rejects a whole oversized drop and reformats its alert without selecting', async () => {
    const wrapper = mount(UiFileUpload, {
      props: {
        modelValue: [{ id: 'original', name: 'original.png', size: 3 }],
        accept: 'image/png',
        maxSize: 4,
        maxFiles: 9,
        rejectBatchOnOverflow: true,
        formatRejection: ({ reason }, { maxFiles }) => `${reason}: ${maxFiles}`,
      },
    });
    const image = new File(['ok'], 'new.png', { type: 'image/png' });
    const text = new File(['bad'], 'notes.txt', { type: 'text/plain' });
    const large = new File(['large'], 'large.png', { type: 'image/png' });
    const drop = (...files: File[]) =>
      wrapper.get('button.ui-file-upload__dropzone').trigger('drop', { dataTransfer: { files } });
    for (const other of [image, text]) {
      await drop(image, other);
      expect(wrapper.get('[role="alert"]').text()).toBe('count: 1');
      expect(wrapper.emitted('reject')?.at(-1)?.[0]).toEqual([
        expect.objectContaining({ file: image, reason: 'count' }),
        expect.objectContaining({ file: other, reason: 'count' }),
      ]);
    }
    await wrapper.setProps({
      formatRejection: ({ reason }, limits) => {
        if (reason === 'count') return `limit ${limits.maxFiles}`;
        return reason === 'type' ? (limits.accept ?? '') : `${limits.maxSize} B`;
      },
    });
    expect(wrapper.get('[role="alert"]').text()).toBe('limit 1');
    expect(wrapper.emitted('reject')).toHaveLength(2);
    await drop(text);
    expect(wrapper.get('[role="alert"]').text()).toBe('image/png');
    await drop(large);
    expect(wrapper.get('[role="alert"]').text()).toBe('4 B');
    await wrapper.setProps({ formatRejection: () => '' });
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    await wrapper.get('input').trigger('change');
    expect(wrapper.emitted('select')).toBeUndefined();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(wrapper.text()).toContain('original.png');
    await drop(image);
    expect(wrapper.emitted('select')).toEqual([[[image]]]);
    expect(wrapper.emitted('update:modelValue')).toEqual([
      [[expect.objectContaining({ file: image })]],
    ]);
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('UiFileUpload validates incoming files, shows progress/errors, and emits remove/retry', async () => {
    const initialItems: FileUploadItem[] = [
      { id: 'f1', name: 'spec.pdf', size: 2048, status: 'uploading', progress: 45 },
      { id: 'f2', name: 'broken.png', size: 1024, status: 'error', error: 'Network interrupted' },
    ];
    const html = await renderToString(
      h(UiFileUpload, { modelValue: initialItems, accept: 'image/*,.pdf' }),
    );
    expect(html).toContain('spec.pdf');
    expect(html).toContain('Network interrupted');
    expect(html).toContain('role="progressbar"');

    const wrapper = mount(UiFileUpload, {
      props: {
        modelValue: initialItems,
        accept: '.png',
        maxSize: 500,
        multiple: true,
      },
    });

    await wrapper.find('button[aria-label="Retry broken.png"]').trigger('click');
    expect(wrapper.emitted('retry')?.[0]).toEqual(['f2']);

    await wrapper.find('button[aria-label="Remove spec.pdf"]').trigger('click');
    expect(wrapper.emitted('remove')?.[0]).toEqual(['f1']);
    const updated = wrapper.emitted('update:modelValue')?.[0]?.[0] as FileUploadItem[] | undefined;
    expect(updated?.map((item) => item.id)).toEqual(['f2']);

    const badFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    const goodFile = new File(['ok'], 'icon.png', { type: 'image/png' });
    await wrapper.find('.ui-file-upload__dropzone').trigger('drop', {
      dataTransfer: { files: [badFile, goodFile] },
    });

    expect(wrapper.emitted('reject')?.[0]?.[0]).toHaveLength(1);
    expect(wrapper.emitted('select')?.[0]?.[0]).toEqual([goodFile]);
    expect(wrapper.find('.ui-file-upload__errors').text()).toContain('notes.txt');
    wrapper.unmount();
  });
});
