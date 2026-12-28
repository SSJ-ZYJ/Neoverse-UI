import { expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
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

function FileUploadHarness({
  initialItems,
  onRetry,
  onRemove,
}: {
  initialItems: FileUploadItem[];
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [items, setItems] = useState<FileUploadItem[]>(initialItems);
  return (
    <UiFileUpload
      value={items}
      accept=".png"
      maxSize={500}
      multiple
      onValueChange={setItems}
      onRetry={onRetry}
      onRemove={onRemove}
    />
  );
}

function installBrowser() {
  const browser = new Window();
  const globals: Record<string, unknown> = {
    document: browser.document,
    File: browser.File,
    getComputedStyle: browser.getComputedStyle.bind(browser),
    HTMLElement: browser.HTMLElement,
    IS_REACT_ACT_ENVIRONMENT: true,
    KeyboardEvent: browser.KeyboardEvent,
    MouseEvent: browser.MouseEvent,
    Node: browser.Node,
    window: browser,
  };
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const [name, value] of Object.entries(globals)) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  }
  const rawContainer = browser.document.createElement('div');
  browser.document.body.append(rawContainer);
  const container = rawContainer as unknown as HTMLElement;
  const restore = async (root: Root | undefined) => {
    if (root) await act(async () => root.unmount());
    await browser.happyDOM.close();
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  };
  return { browser, container, restore };
}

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

  const { browser, container, restore } = installBrowser();
  let root: Root | undefined;
  let lastSelected: string[] = [];
  try {
    root = createRoot(container);
    await act(async () => {
      root?.render(
        <UiTree
          items={treeItems}
          selectionMode="multiple"
          showLines
          ariaLabel="Workspace tree"
          onSelectedIdsChange={(ids) => {
            lastSelected = ids;
          }}
        />,
      );
    });

    const packagesItem = container.querySelector('[data-tree-id="packages"]') as HTMLElement | null;
    expect(packagesItem?.getAttribute('aria-expanded')).toBe('false');

    await act(async () => {
      packagesItem?.dispatchEvent(
        new browser.KeyboardEvent('keydown', {
          key: 'ArrowRight',
          bubbles: true,
        }) as unknown as Event,
      );
    });
    expect(packagesItem?.getAttribute('aria-expanded')).toBe('true');

    const tokensRow = container.querySelector(
      '[data-tree-id="tokens"] .ui-tree__row',
    ) as HTMLElement | null;
    const reactRow = container.querySelector(
      '[data-tree-id="react"] .ui-tree__row',
    ) as HTMLElement | null;
    await act(async () => {
      tokensRow?.click();
    });
    await act(async () => {
      reactRow?.click();
    });
    expect(lastSelected).toEqual(['tokens', 'react']);

    await act(async () => {
      packagesItem?.dispatchEvent(
        new browser.KeyboardEvent('keydown', { key: '*', bubbles: true }) as unknown as Event,
      );
    });
    expect(container.querySelector('[data-tree-id="docs"]')?.getAttribute('aria-expanded')).toBe(
      'true',
    );
  } finally {
    await restore(root);
  }
});

test('UiCarousel renders SSR markup and navigates via buttons, dots, and keyboard', async () => {
  const html = renderToStaticMarkup(
    <UiCarousel items={carouselItems} ariaLabel="Material showcase" />,
  );
  expect(html).toContain('aria-roledescription="carousel"');
  expect(html).toContain('Aurora Glass');

  const { browser, container, restore } = installBrowser();
  let root: Root | undefined;
  const changes: number[] = [];
  try {
    root = createRoot(container);
    await act(async () => {
      root?.render(
        <UiCarousel
          items={carouselItems}
          loop
          ariaLabel="Material showcase"
          onValueChange={(index) => changes.push(index)}
        />,
      );
    });

    const nextBtn = container.querySelector(
      'button[aria-label="Next slide"]',
    ) as HTMLButtonElement | null;
    const viewport = container.querySelector('.ui-carousel__viewport') as HTMLDivElement | null;
    await act(async () => {
      nextBtn?.click();
    });
    await act(async () => {
      viewport?.dispatchEvent(
        new browser.KeyboardEvent('keydown', { key: 'End', bubbles: true }) as unknown as Event,
      );
    });
    await act(async () => {
      nextBtn?.click();
    });
    expect(changes).toEqual([1, 2, 0]);
  } finally {
    await restore(root);
  }
});

test('UiFileUpload keeps the previous file and translates one live alert for a refused batch', async () => {
  const { browser, container, restore } = installBrowser();
  const selected: File[][] = [];
  const updates: FileUploadItem[][] = [];
  const rejected: FileUploadRejection[][] = [];
  const image = new File(['ok'], 'new.png', { type: 'image/png' });
  const text = new File(['bad'], 'notes.txt', { type: 'text/plain' });
  const large = new File(['large'], 'large.png', { type: 'image/png' });
  const root = createRoot(container);
  const render = (label: string) =>
    act(async () => {
      root.render(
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
    });
  const drop = (...files: File[]) =>
    act(async () => {
      const event = new browser.Event('drop', { bubbles: true });
      Object.defineProperty(event, 'dataTransfer', { value: { files } });
      container
        .querySelector('.ui-file-upload__dropzone')
        ?.dispatchEvent(event as unknown as Event);
    });
  const message = () => container.querySelector('[role="alert"]')?.textContent;
  try {
    await render('maximum');
    for (const other of [image, text]) {
      await drop(image, other);
      expect(message()).toBe('maximum: 1');
      expect(rejected.at(-1)?.map(({ file, reason }) => [file, reason])).toEqual([
        [image, 'count'],
        [other, 'count'],
      ]);
    }
    await render('limit');
    expect(message()).toBe('limit: 1');
    expect(rejected).toHaveLength(2);
    await drop(text);
    expect(message()).toBe('limit: image/png');
    await drop(large);
    expect(message()).toBe('limit: 4');
    await render('');
    expect(message()).toBeUndefined();
    await drop();
    expect(selected).toEqual([]);
    expect(updates).toEqual([]);
    expect(container.textContent).toContain('original.png');
    await drop(image);
    expect(selected).toEqual([[image]]);
    expect(updates).toEqual([[expect.objectContaining({ file: image })]]);
    expect(message()).toBeUndefined();
  } finally {
    await restore(root);
  }
});

test('UiFileUpload renders SSR progress/errors and emits remove/retry/select/reject', async () => {
  const initialItems: FileUploadItem[] = [
    { id: 'f1', name: 'spec.pdf', size: 2048, status: 'uploading', progress: 45 },
    { id: 'f2', name: 'broken.png', size: 1024, status: 'error', error: 'Network interrupted' },
  ];
  const html = renderToStaticMarkup(<UiFileUpload value={initialItems} accept="image/*,.pdf" />);
  expect(html).toContain('spec.pdf');
  expect(html).toContain('Network interrupted');
  expect(html).toContain('role="progressbar"');

  const { container, restore } = installBrowser();
  let root: Root | undefined;
  const retried: string[] = [];
  const removed: string[] = [];

  try {
    root = createRoot(container);
    await act(async () => {
      root?.render(
        <FileUploadHarness
          initialItems={initialItems}
          onRetry={(id) => retried.push(id)}
          onRemove={(id) => removed.push(id)}
        />,
      );
    });

    const retryBtn = container.querySelector(
      'button[aria-label="Retry broken.png"]',
    ) as HTMLButtonElement | null;
    const removeBtn = container.querySelector(
      'button[aria-label="Remove spec.pdf"]',
    ) as HTMLButtonElement | null;
    await act(async () => {
      retryBtn?.click();
    });
    await act(async () => {
      removeBtn?.click();
    });
    expect(retried).toEqual(['f2']);
    expect(removed).toEqual(['f1']);
    expect(container.textContent).not.toContain('spec.pdf');
    expect(container.textContent).toContain('broken.png');
  } finally {
    await restore(root);
  }
});
