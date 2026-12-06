export type TreeSelectionMode = 'none' | 'single' | 'multiple';

export interface TreeNodeData {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;
  children?: readonly TreeNodeData[];
}

export interface FlattenedTreeNode<T extends TreeNodeData = TreeNodeData> {
  id: string;
  node: T;
  level: number;
  parentId: string | null;
  setSize: number;
  posInSet: number;
  hasChildren: boolean;
  expanded: boolean;
  disabled: boolean;
}

export const treeCssVariables = {
  gap: '--neoverse-tree-gap',
  indent: '--neoverse-tree-indent',
  rowMinHeight: '--neoverse-tree-row-min-height',
  rowPaddingBlock: '--neoverse-tree-row-padding-block',
  rowPaddingInline: '--neoverse-tree-row-padding-inline',
  rowRadius: '--neoverse-tree-row-radius',
  toggleSize: '--neoverse-tree-toggle-size',
  chevronSize: '--neoverse-tree-chevron-size',
  guideColor: '--neoverse-tree-guide-color',
  guideWidth: '--neoverse-tree-guide-width',
  foreground: '--neoverse-tree-foreground',
  descriptionForeground: '--neoverse-tree-description-foreground',
  hoverBackground: '--neoverse-tree-hover-background',
  activeBackground: '--neoverse-tree-active-background',
  selectedBackground: '--neoverse-tree-selected-background',
  selectedForeground: '--neoverse-tree-selected-foreground',
  disabledOpacity: '--neoverse-tree-disabled-opacity',
} as const;

export type TreeToken = keyof typeof treeCssVariables;

export function flattenVisibleTree<T extends TreeNodeData>(
  nodes: readonly T[],
  expandedIds: ReadonlySet<string>,
  level = 1,
  parentId: string | null = null,
): FlattenedTreeNode<T>[] {
  const result: FlattenedTreeNode<T>[] = [];
  const setSize = nodes.length;

  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index];
    if (node === undefined) continue;
    const children = (node.children ?? []) as readonly T[];
    const hasChildren = children.length > 0;
    const expanded = hasChildren && expandedIds.has(node.id);
    result.push({
      id: node.id,
      node,
      level,
      parentId,
      setSize,
      posInSet: index + 1,
      hasChildren,
      expanded,
      disabled: node.disabled === true,
    });
    if (expanded) {
      result.push(...flattenVisibleTree(children, expandedIds, level + 1, node.id));
    }
  }

  return result;
}

export function toggleTreeExpanded(
  expandedIds: readonly string[],
  id: string,
  expanded?: boolean,
): string[] {
  const next = new Set(expandedIds);
  const shouldExpand = expanded ?? !next.has(id);
  if (shouldExpand) {
    next.add(id);
  } else {
    next.delete(id);
  }
  return [...next];
}

function findSiblingNodes(
  nodes: readonly TreeNodeData[],
  targetId: string,
): readonly TreeNodeData[] | undefined {
  if (nodes.some((node) => node.id === targetId)) {
    return nodes;
  }
  for (const node of nodes) {
    if (node.children && node.children.length > 0) {
      const found = findSiblingNodes(node.children, targetId);
      if (found !== undefined) return found;
    }
  }
  return undefined;
}

export function expandTreeSiblings(
  nodes: readonly TreeNodeData[],
  expandedIds: readonly string[],
  targetId: string,
): string[] {
  const siblings = findSiblingNodes(nodes, targetId);
  if (siblings === undefined) return [...expandedIds];
  const next = new Set(expandedIds);
  for (const sibling of siblings) {
    if (!sibling.disabled && sibling.children && sibling.children.length > 0) {
      next.add(sibling.id);
    }
  }
  return [...next];
}

export function toggleTreeSelection(
  selectedIds: readonly string[],
  id: string,
  mode: TreeSelectionMode,
): string[] {
  if (mode === 'none') return [...selectedIds];
  if (mode === 'single') return [id];
  const next = new Set(selectedIds);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return [...next];
}

export function findTreeTypeaheadMatch<T extends TreeNodeData>(
  visible: readonly FlattenedTreeNode<T>[],
  activeId: string | null,
  char: string,
): FlattenedTreeNode<T> | undefined {
  const needle = char.trim().toLowerCase();
  if (needle.length !== 1 || visible.length === 0) return undefined;
  const startIndex = visible.findIndex((item) => item.id === activeId);
  for (let offset = 1; offset <= visible.length; offset += 1) {
    const candidate = visible[(startIndex + offset) % visible.length];
    if (
      candidate !== undefined &&
      !candidate.disabled &&
      candidate.node.label.trim().toLowerCase().startsWith(needle)
    ) {
      return candidate;
    }
  }
  return undefined;
}
