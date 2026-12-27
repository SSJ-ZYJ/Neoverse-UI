import { expect, test } from 'bun:test';
import {
  clampCarouselIndex,
  cssVariables,
  expandTreeSiblings,
  findTreeTypeaheadMatch,
  flattenVisibleTree,
  formatFileSize,
  matchesFileAccept,
  normalizeSlidesPerView,
  resolveCarouselPageCount,
  stepCarouselIndex,
  type TreeNodeData,
  toggleTreeExpanded,
  toggleTreeSelection,
  validateUploadFiles,
} from '../index.js';

const sampleTree: readonly TreeNodeData[] = [
  {
    id: 'packages',
    label: 'packages',
    children: [
      { id: 'tokens', label: 'tokens' },
      {
        id: 'vue',
        label: 'vue',
        children: [{ id: 'tree', label: 'UiTree.vue' }],
      },
      {
        id: 'disabled-pkg',
        label: 'deprecated',
        disabled: true,
        children: [{ id: 'x', label: 'x' }],
      },
    ],
  },
  { id: 'docs', label: 'docs', children: [{ id: 'arch', label: 'architecture.md' }] },
];

test('flattens visible tree nodes, toggles expansion, and expands siblings', () => {
  const collapsed = flattenVisibleTree(sampleTree, new Set());
  expect(collapsed.map((n) => [n.id, n.level, n.posInSet, n.setSize, n.hasChildren])).toEqual([
    ['packages', 1, 1, 2, true],
    ['docs', 1, 2, 2, true],
  ]);

  const expanded = flattenVisibleTree(sampleTree, new Set(['packages', 'vue']));
  expect(expanded.map((n) => [n.id, n.level, n.parentId])).toEqual([
    ['packages', 1, null],
    ['tokens', 2, 'packages'],
    ['vue', 2, 'packages'],
    ['tree', 3, 'vue'],
    ['disabled-pkg', 2, 'packages'],
    ['docs', 1, null],
  ]);

  expect(toggleTreeExpanded(['packages'], 'docs')).toEqual(['packages', 'docs']);
  expect(toggleTreeExpanded(['packages', 'docs'], 'packages')).toEqual(['docs']);
  expect(toggleTreeExpanded(['packages'], 'packages', true)).toEqual(['packages']);

  expect(expandTreeSiblings(sampleTree, [], 'packages').sort()).toEqual(['docs', 'packages']);
  expect(expandTreeSiblings(sampleTree, ['packages'], 'tokens').sort()).toEqual([
    'packages',
    'vue',
  ]);
});

test('handles tree selection modes and typeahead matching', () => {
  expect(toggleTreeSelection(['tokens'], 'docs', 'none')).toEqual(['tokens']);
  expect(toggleTreeSelection(['tokens'], 'docs', 'single')).toEqual(['docs']);
  expect(toggleTreeSelection(['tokens'], 'docs', 'multiple')).toEqual(['tokens', 'docs']);
  expect(toggleTreeSelection(['tokens', 'docs'], 'tokens', 'multiple')).toEqual(['docs']);

  const visible = flattenVisibleTree(sampleTree, new Set(['packages', 'vue']));
  expect(findTreeTypeaheadMatch(visible, 'packages', 'v')?.id).toBe('vue');
  expect(findTreeTypeaheadMatch(visible, 'vue', 'd')?.id).toBe('docs');
  expect(findTreeTypeaheadMatch(visible, 'docs', 'p')?.id).toBe('packages');
  expect(findTreeTypeaheadMatch(visible, 'docs', 'z')).toBeUndefined();
});

test('computes carousel pages, clamping, and looping deterministically', () => {
  expect(normalizeSlidesPerView(2.8)).toBe(2);
  expect(normalizeSlidesPerView(0)).toBe(1);
  expect(normalizeSlidesPerView(12)).toBe(6);
  expect(resolveCarouselPageCount(5, 1)).toBe(5);
  expect(resolveCarouselPageCount(5, 2)).toBe(4);
  expect(resolveCarouselPageCount(2, 4)).toBe(1);
  expect(resolveCarouselPageCount(0, 1)).toBe(0);

  expect(clampCarouselIndex(-1, 4, false)).toBe(0);
  expect(clampCarouselIndex(9, 4, false)).toBe(3);
  expect(clampCarouselIndex(-1, 4, true)).toBe(3);
  expect(clampCarouselIndex(4, 4, true)).toBe(0);

  expect(stepCarouselIndex(3, 1, 4, false)).toBe(3);
  expect(stepCarouselIndex(3, 1, 4, true)).toBe(0);
  expect(stepCarouselIndex(0, -1, 4, true)).toBe(3);
  expect(stepCarouselIndex(2, 1, 5, false, 2)).toBe(3);
});

test('validates file uploads and formats byte sizes cleanly', () => {
  expect(formatFileSize(0)).toBe('0 B');
  expect(formatFileSize(512)).toBe('512 B');
  expect(formatFileSize(1536)).toBe('1.5 KB');
  expect(formatFileSize(2 * 1024 * 1024)).toBe('2 MB');

  const png = { name: 'cover.png', size: 1024, type: 'image/png' };
  const pdf = { name: 'guide.pdf', size: 4096, type: 'application/pdf' };
  const largePng = { name: 'hero.PNG', size: 10_000, type: 'image/png' };
  const extraPng = { name: 'extra.png', size: 512, type: 'image/png' };

  expect(matchesFileAccept(png, 'image/*,.pdf')).toBe(true);
  expect(matchesFileAccept(pdf, '.pdf')).toBe(true);
  expect(matchesFileAccept(pdf, 'image/*')).toBe(false);

  const result = validateUploadFiles([png, pdf, largePng, extraPng], {
    accept: 'image/*',
    maxSize: 5000,
    maxFiles: 2,
    existingCount: 1,
  });

  expect(result.accepted).toEqual([png]);
  expect(result.rejections.map((r) => [r.file.name, r.reason])).toEqual([
    ['guide.pdf', 'type'],
    ['hero.PNG', 'size'],
    ['extra.png', 'count'],
  ]);
});

test('batch overflow counts the original drop before validating individual files', () => {
  const cover = { name: 'cover.png', size: 512, type: 'image/png' };
  const text = { name: 'notes.txt', size: 1024, type: 'text/plain' };
  const options = { accept: 'image/*', maxFiles: 1, rejectBatchOnOverflow: true };
  for (const files of [
    [cover, cover],
    [cover, text],
    [text, cover],
  ]) {
    const result = validateUploadFiles(files, options);
    expect(result.accepted).toEqual([]);
    expect(result.rejections).toEqual(
      files.map((file) => ({ file, reason: 'count', message: 'At most 1 file can be selected.' })),
    );
  }

  const multiple = { ...options, maxFiles: 3, existingCount: 1 };
  expect(validateUploadFiles([cover, text], multiple).accepted).toEqual([cover]);
  expect(validateUploadFiles([cover, text, cover], multiple).accepted).toEqual([]);
  expect(validateUploadFiles([], multiple)).toEqual({ accepted: [], rejections: [] });
});

test('registers tree, carousel, and fileUpload token maps in cssVariables', () => {
  expect(cssVariables.components.tree.indent).toBe('--neoverse-tree-indent');
  expect(cssVariables.components.carousel.radius).toBe('--neoverse-carousel-radius');
  expect(cssVariables.components.fileUpload.radius).toBe('--neoverse-file-upload-radius');
});
