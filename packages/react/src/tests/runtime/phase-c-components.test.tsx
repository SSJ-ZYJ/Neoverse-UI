import { expect, test, vi } from 'bun:test';
import { act, type ComponentProps, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  type CarouselItem,
  type FileUploadItem,
  type FileUploadRejection,
  type TreeNode,
  UiCarousel,
  UiFileUpload,
  UiTree,
} from '../../index.js';
import { withBrowser } from '../browser.test-support';

const treeItems: readonly TreeNode[] = [
  {
    id: 'packages',
    label: 'packages',
    children: [
      { id: 'tokens', label: 'tokens', description: 'CSS variables' },
      { id: 'react', label: 'react' },
    ],
  },
  { id: 'docs', label: 'docs', children: [{ id: 'arch', label: 'architecture.md' }] },
];

const carouselItems: readonly CarouselItem[] = [
  { id: 's1', label: 'Aurora Glass', caption: 'Adaptive translucency' },
  { id: 's2', label: 'Frosted', caption: 'Native backdrop blur' },
  { id: 's3', label: 'Solid', caption: 'Opaque semantic surface' },
];

test('UiTree renders SSR semantics and supports keyboard expand, sibling expand, and multi-selection', async () => {
  const html = renderToStaticMarkup(
    <UiTree
      items={treeItems}
      defaultExpandedIds={['packages']}
      defaultSelectedIds={['tokens']}
      ariaLabel="Workspace tree"
    />,
  );
  expect(html).toContain('role="tree"');
  expect(html).toContain('aria-expanded="true"');
  expect(html).toContain('aria-selected="true"');
  expect(html).toContain('tokens');

  await withBrowser(async ({ browser, container, render }) => {
    let lastSelected: string[] = [];
    await render(
      <UiTree
        items={treeItems}
        selectionMode="multiple"
        ariaLabel="Workspace tree"
        onSelectedIdsChange={(ids) => {
          lastSelected = ids;
        }}
      />,
    );
    const packages = container.querySelector('[data-tree-id="packages"]');
    const press = (key: string) =>
      act(() => {
        packages?.dispatchEvent(new browser.KeyboardEvent('keydown', { key, bubbles: true }));
      });
    expect(packages?.getAttribute('aria-expanded')).toBe('false');
    await press('ArrowRight');
    expect(packages?.getAttribute('aria-expanded')).toBe('true');
    for (const id of ['tokens', 'react']) {
      const row = container.querySelector(`[data-tree-id="${id}"] .ui-tree__row`);
      if (!(row instanceof browser.HTMLElement)) throw new Error(`Missing ${id} row`);
      await act(() => row.click());
    }
    expect(lastSelected).toEqual(['tokens', 'react']);
    await press('*');
    expect(container.querySelector('[data-tree-id="docs"]')?.getAttribute('aria-expanded')).toBe(
      'true',
    );
  });
});

test('UiCarousel renders slides on the server and loops after keyboard navigation', async () => {
  const changes: number[] = [];
  const carousel = (
    <UiCarousel
      items={carouselItems}
      loop
      ariaLabel="Material showcase"
      onValueChange={(index) => changes.push(index)}
    />
  );
  const html = renderToStaticMarkup(carousel);
  expect(html).toContain('aria-roledescription="carousel"');
  expect(html).toContain('Aurora Glass');
  await withBrowser(async ({ browser, container, render }) => {
    await render(carousel);
    const next = container.querySelector('button[aria-label="Next slide"]');
    if (!(next instanceof browser.HTMLButtonElement)) throw new Error('Missing next slide button');
    await act(() => next.click());
    await act(() => {
      container
        .querySelector('.ui-carousel__viewport')
        ?.dispatchEvent(new browser.KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    await act(() => next.click());
    expect(changes).toEqual([1, 2, 0]);
  });
});

test('UiCarousel starts and pauses autoplay with document visibility', () =>
  withBrowser(async ({ browser, render }) => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    try {
      Object.defineProperty(browser.document, 'hidden', { configurable: true, value: true });
      const changes: number[] = [];
      await render(
        <UiCarousel
          items={carouselItems}
          autoplay
          interval={1000}
          ariaLabel="Material showcase"
          onValueChange={(index) => changes.push(index)}
        />,
      );
      await act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(changes).toEqual([]);

      Object.defineProperty(browser.document, 'hidden', { configurable: true, value: false });
      await act(() => {
        browser.document.dispatchEvent(new browser.Event('visibilitychange'));
      });
      await act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(changes).toEqual([1]);

      Object.defineProperty(browser.document, 'hidden', { configurable: true, value: true });
      await act(() => {
        browser.document.dispatchEvent(new browser.Event('visibilitychange'));
      });
      await act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(changes).toEqual([1]);

      Object.defineProperty(browser.document, 'hidden', { configurable: true, value: false });
      await act(() => {
        browser.document.dispatchEvent(new browser.Event('visibilitychange'));
      });
      await act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(changes).toEqual([1, 2]);
    } finally {
      vi.useRealTimers();
    }
  }));

test('UiFileUpload keeps the previous file and translates one live alert for a refused batch', () =>
  withBrowser(async ({ browser, container, render }) => {
    const selected: File[][] = [];
    const updates: FileUploadItem[][] = [];
    const rejected: FileUploadRejection[][] = [];
    const image = new File(['ok'], 'new.png', { type: 'image/png' });
    const text = new File(['bad'], 'notes.txt', { type: 'text/plain' });
    const large = new File(['large'], 'large.png', { type: 'image/png' });
    const show = (label: string) =>
      render(
        <UiFileUpload
          value={[{ id: 'original', name: 'original.png', size: 3 }]}
          accept="image/png"
          maxSize={4}
          maxFiles={9}
          rejectBatchOnOverflow
          formatRejection={({ reason }, { accept, maxSize, maxFiles }) => {
            if (!label) return '';
            const limit = reason === 'count' ? maxFiles : reason === 'size' ? maxSize : accept;
            return `${label}: ${limit}`;
          }}
          onReject={(files) => rejected.push(files)}
          onSelect={(files) => selected.push(files)}
          onValueChange={(items) => updates.push(items)}
        />,
      );
    const drop = (...files: File[]) =>
      act(() => {
        const event = new browser.Event('drop', { bubbles: true });
        Object.defineProperty(event, 'dataTransfer', { value: { files } });
        container.querySelector('.ui-file-upload__dropzone')?.dispatchEvent(event);
      });
    const message = () => container.querySelector('[role="alert"]')?.textContent;
    await show('maximum');
    for (const other of [image, text]) {
      await drop(image, other);
      expect(message()).toBe('maximum: 1');
      expect(rejected.at(-1)?.map(({ file, reason }) => [file, reason])).toEqual([
        [image, 'count'],
        [other, 'count'],
      ]);
    }
    await show('limit');
    expect(message()).toBe('limit: 1');
    expect(rejected).toHaveLength(2);
    await drop(text);
    expect(message()).toBe('limit: image/png');
    await drop(large);
    expect(message()).toBe('limit: 4');
    await show('');
    expect(message()).toBeUndefined();
    await drop();
    expect(selected).toEqual([]);
    expect(updates).toEqual([]);
    expect(container.textContent).toContain('original.png');
    await drop(image);
    expect(selected).toEqual([[image]]);
    expect(updates).toEqual([[expect.objectContaining({ file: image })]]);
    expect(message()).toBeUndefined();
  }));

function Upload(props: Pick<ComponentProps<typeof UiFileUpload>, 'onRetry' | 'onRemove'>) {
  const [items, setItems] = useState<FileUploadItem[]>([
    { id: 'f1', name: 'spec.pdf', size: 2048, status: 'uploading', progress: 45 },
    { id: 'f2', name: 'broken.png', size: 1024, status: 'error', error: 'Network interrupted' },
  ]);
  return <UiFileUpload value={items} multiple onValueChange={setItems} {...props} />;
}

test('UiFileUpload shows progress and errors and allows retry and removal', async () => {
  const retried: string[] = [];
  const removed: string[] = [];
  const upload = <Upload onRetry={(id) => retried.push(id)} onRemove={(id) => removed.push(id)} />;
  const html = renderToStaticMarkup(upload);
  expect(html).toContain('spec.pdf');
  expect(html).toContain('Network interrupted');
  expect(html).toContain('role="progressbar"');
  await withBrowser(async ({ browser, container, render }) => {
    await render(upload);
    for (const label of ['Retry broken.png', 'Remove spec.pdf']) {
      const button = container.querySelector(`button[aria-label="${label}"]`);
      if (!(button instanceof browser.HTMLButtonElement)) throw new Error(`Missing ${label}`);
      await act(() => button.click());
    }
    expect(retried).toEqual(['f2']);
    expect(removed).toEqual(['f1']);
    expect(container.textContent).not.toContain('spec.pdf');
    expect(container.textContent).toContain('broken.png');
  });
});
