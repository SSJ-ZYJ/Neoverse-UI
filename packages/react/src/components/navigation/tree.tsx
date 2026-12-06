import { focusElement, markPointerModality } from '@neoverse-ui/overlay-runtime';
import {
  expandTreeSiblings,
  findTreeTypeaheadMatch,
  flattenVisibleTree,
  type TreeSelectionMode,
  toggleTreeExpanded,
  toggleTreeSelection,
} from '@neoverse-ui/tokens';
import {
  type ComponentPropsWithRef,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { mergeClassNames } from '../../internal.js';

export type { TreeSelectionMode };

export interface TreeNode {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;
  children?: readonly TreeNode[];
}

export interface TreeNodeRenderState {
  node: TreeNode;
  expanded: boolean;
  selected: boolean;
  level: number;
  hasChildren: boolean;
}

export interface UiTreeProps
  extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'onSelect' | 'defaultValue'> {
  items: readonly TreeNode[];
  selectionMode?: TreeSelectionMode;
  expandedIds?: readonly string[] | undefined;
  defaultExpandedIds?: readonly string[];
  selectedIds?: readonly string[] | undefined;
  defaultSelectedIds?: readonly string[];
  showLines?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  onExpandedIdsChange?: (ids: string[]) => void;
  onSelectedIdsChange?: (ids: string[]) => void;
  renderNode?: (state: TreeNodeRenderState) => ReactNode;
}

function markPointerFocus(event: PointerEvent<HTMLElement>): void {
  event.currentTarget.dataset.neoverseFocusOrigin = 'pointer';
  markPointerModality(event.currentTarget.ownerDocument);
}

function clearPointerFocus(event: FocusEvent<HTMLElement>): void {
  delete event.currentTarget.dataset.neoverseFocusOrigin;
}

export function UiTree({
  items,
  selectionMode = 'single',
  expandedIds: controlledExpanded,
  defaultExpandedIds = [],
  selectedIds: controlledSelected,
  defaultSelectedIds = [],
  showLines = false,
  disabled = false,
  ariaLabel = 'Tree',
  onExpandedIdsChange,
  onSelectedIdsChange,
  renderNode,
  className,
  ref,
  ...rest
}: UiTreeProps) {
  const treeId = useId();
  const internalRef = useRef<HTMLDivElement | null>(null);
  const [uncontrolledExpanded, setUncontrolledExpanded] = useState<string[]>(() => [
    ...defaultExpandedIds,
  ]);
  const [uncontrolledSelected, setUncontrolledSelected] = useState<string[]>(() => [
    ...defaultSelectedIds,
  ]);

  const expandedList =
    controlledExpanded !== undefined ? [...controlledExpanded] : uncontrolledExpanded;
  const selectedList =
    controlledSelected !== undefined ? [...controlledSelected] : uncontrolledSelected;
  const expandedSet = useMemo(() => new Set(expandedList), [expandedList]);
  const selectedSet = useMemo(() => new Set(selectedList), [selectedList]);
  const visibleNodes = useMemo(() => flattenVisibleTree(items, expandedSet), [items, expandedSet]);
  const visibleMap = useMemo(
    () => new Map(visibleNodes.map((entry) => [entry.id, entry])),
    [visibleNodes],
  );

  const [activeId, setActiveId] = useState<string | null>(() => {
    const first = visibleNodes.find((entry) => !entry.disabled) ?? visibleNodes[0];
    return first?.id ?? null;
  });

  useEffect(() => {
    if (visibleNodes.length === 0) {
      if (activeId !== null) setActiveId(null);
      return;
    }
    if (activeId === null || !visibleNodes.some((entry) => entry.id === activeId)) {
      const first = visibleNodes.find((entry) => !entry.disabled) ?? visibleNodes[0];
      setActiveId(first?.id ?? null);
    }
  }, [visibleNodes, activeId]);

  const itemDomId = (id: string): string => `${treeId}-item-${id}`;

  const focusItem = (id: string): void => {
    setActiveId(id);
    queueMicrotask(() => {
      const target = internalRef.current?.ownerDocument.getElementById(itemDomId(id));
      if (target) focusElement(target);
    });
  };

  const commitExpanded = (next: string[]): void => {
    if (controlledExpanded === undefined) setUncontrolledExpanded(next);
    onExpandedIdsChange?.(next);
  };

  const toggleExpand = (id: string, nextExpanded?: boolean): void => {
    if (disabled) return;
    if (visibleMap.get(id)?.disabled) return;
    commitExpanded(toggleTreeExpanded(expandedList, id, nextExpanded));
  };

  const toggleSelect = (id: string): void => {
    if (disabled || selectionMode === 'none') return;
    if (visibleMap.get(id)?.disabled) return;
    const next = toggleTreeSelection(selectedList, id, selectionMode);
    if (controlledSelected === undefined) setUncontrolledSelected(next);
    onSelectedIdsChange?.(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>, id: string): void => {
    if (event.target !== event.currentTarget) return;
    const currentIndex = visibleNodes.findIndex((entry) => entry.id === id);
    const current = visibleNodes[currentIndex];
    if (!current) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = visibleNodes[currentIndex + 1];
      if (next) focusItem(next.id);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = visibleNodes[currentIndex - 1];
      if (prev) focusItem(prev.id);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      if (visibleNodes[0]) focusItem(visibleNodes[0].id);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      const last = visibleNodes.at(-1);
      if (last) focusItem(last.id);
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (current.hasChildren && !current.disabled && !disabled) {
        if (!current.expanded) {
          toggleExpand(current.id, true);
        } else {
          const firstChild = visibleNodes[currentIndex + 1];
          if (firstChild && firstChild.parentId === current.id) focusItem(firstChild.id);
        }
      }
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (current.hasChildren && current.expanded && !current.disabled && !disabled) {
        toggleExpand(current.id, false);
      } else if (current.parentId !== null) {
        focusItem(current.parentId);
      }
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (disabled || current.disabled) return;
      if (selectionMode === 'none') {
        if (current.hasChildren) toggleExpand(current.id);
      } else {
        toggleSelect(current.id);
      }
      return;
    }
    if (event.key === '*') {
      event.preventDefault();
      if (disabled) return;
      commitExpanded(expandTreeSiblings(items, expandedList, current.id));
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const match = findTreeTypeaheadMatch(visibleNodes, current.id, event.key);
      if (match) {
        event.preventDefault();
        focusItem(match.id);
      }
    }
  };

  const renderNodes = (nodes: readonly TreeNode[], level: number): ReactNode => {
    const setSize = nodes.length;
    return nodes.map((node, index) => {
      const children = node.children ?? [];
      const hasChildren = children.length > 0;
      const expanded = hasChildren && expandedSet.has(node.id);
      const selected = selectedSet.has(node.id);
      const isDisabled = disabled || node.disabled === true;
      const isActive = activeId === node.id;

      return (
        <div
          key={node.id}
          id={itemDomId(node.id)}
          className="ui-tree__item"
          role="treeitem"
          tabIndex={isActive ? 0 : -1}
          aria-level={level}
          aria-setsize={setSize}
          aria-posinset={index + 1}
          aria-expanded={hasChildren ? expanded : undefined}
          aria-selected={selectionMode === 'none' ? undefined : selected}
          aria-disabled={isDisabled ? true : undefined}
          data-tree-id={node.id}
          onFocus={() => setActiveId(node.id)}
          onPointerDown={markPointerFocus}
          onBlur={clearPointerFocus}
          onClick={(event) => {
            event.stopPropagation();
            setActiveId(node.id);
            if (isDisabled) return;
            if (selectionMode === 'none') {
              if (hasChildren) toggleExpand(node.id);
            } else {
              toggleSelect(node.id);
            }
          }}
          onKeyDown={(event) => handleKeyDown(event, node.id)}
        >
          <div className="ui-tree__row">
            {hasChildren ? (
              <button
                type="button"
                className="ui-tree__toggle"
                tabIndex={-1}
                disabled={isDisabled}
                aria-label={expanded ? `Collapse ${node.label}` : `Expand ${node.label}`}
                onClick={(event) => {
                  event.stopPropagation();
                  setActiveId(node.id);
                  toggleExpand(node.id);
                }}
              >
                <svg className="ui-tree__chevron" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M6 4l4 4-4 4" />
                </svg>
              </button>
            ) : (
              <span className="ui-tree__toggle ui-tree__toggle--spacer" aria-hidden="true" />
            )}

            <div className="ui-tree__content">
              {renderNode ? (
                renderNode({ node, expanded, selected, level, hasChildren })
              ) : (
                <>
                  <span className="ui-tree__label">{node.label}</span>
                  {node.description ? (
                    <span className="ui-tree__description">{node.description}</span>
                  ) : null}
                </>
              )}
            </div>
          </div>

          {hasChildren && expanded ? (
            // biome-ignore lint/a11y/useSemanticElements: WAI-ARIA TreeView nested branches use role="group", not form <fieldset>.
            <div className="ui-tree__group" role="group">
              {renderNodes(children, level + 1)}
            </div>
          ) : null}
        </div>
      );
    });
  };

  return (
    <div
      {...rest}
      ref={(node) => {
        internalRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      role="tree"
      aria-label={ariaLabel}
      aria-multiselectable={selectionMode === 'multiple' ? true : undefined}
      aria-disabled={disabled ? true : undefined}
      className={mergeClassNames('ui-tree', showLines && 'ui-tree--lines', className)}
    >
      {renderNodes(items, 1)}
    </div>
  );
}
