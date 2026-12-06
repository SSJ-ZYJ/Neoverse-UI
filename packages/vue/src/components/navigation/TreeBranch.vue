<script setup lang="ts">
import type { TreeNode, TreeSelectionMode } from '../../types/expansion';

defineOptions({ name: 'TreeBranch' });

const props = defineProps<{
  nodes: readonly TreeNode[];
  level: number;
  expandedSet: ReadonlySet<string>;
  selectedSet: ReadonlySet<string>;
  activeId: string | null;
  selectionMode: TreeSelectionMode;
  disabled: boolean;
  itemDomId: (id: string) => string;
  onFocusItem: (id: string) => void;
  onToggleExpand: (id: string) => void;
  onSelectOrToggle: (node: TreeNode, hasChildren: boolean) => void;
  onItemKeyDown: (event: KeyboardEvent, id: string) => void;
  onItemPointerDown: (event: PointerEvent) => void;
  onItemBlur: (event: FocusEvent) => void;
}>();

defineSlots<{
  node?: (props: {
    node: TreeNode;
    expanded: boolean;
    selected: boolean;
    level: number;
    hasChildren: boolean;
  }) => unknown;
}>();
</script>

<template>
  <div
    v-for="(node, index) in props.nodes"
    :key="node.id"
    :id="props.itemDomId(node.id)"
    class="ui-tree__item"
    role="treeitem"
    :tabindex="props.activeId === node.id ? 0 : -1"
    :aria-level="props.level"
    :aria-setsize="props.nodes.length"
    :aria-posinset="index + 1"
    :aria-expanded="(node.children?.length ?? 0) > 0 ? props.expandedSet.has(node.id) : undefined"
    :aria-selected="props.selectionMode === 'none' ? undefined : props.selectedSet.has(node.id)"
    :aria-disabled="props.disabled || node.disabled ? 'true' : undefined"
    :data-tree-id="node.id"
    @focus="props.onFocusItem(node.id)"
    @pointerdown="props.onItemPointerDown"
    @blur="props.onItemBlur"
    @click.stop="props.onSelectOrToggle(node, (node.children?.length ?? 0) > 0)"
    @keydown="(event) => props.onItemKeyDown(event, node.id)"
  >
    <div class="ui-tree__row">
      <button
        v-if="(node.children?.length ?? 0) > 0"
        type="button"
        class="ui-tree__toggle"
        tabindex="-1"
        :disabled="props.disabled || node.disabled"
        :aria-label="
          props.expandedSet.has(node.id) ? `Collapse ${node.label}` : `Expand ${node.label}`
        "
        @click.stop="props.onToggleExpand(node.id)"
      >
        <svg class="ui-tree__chevron" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M6 4l4 4-4 4" />
        </svg>
      </button>
      <span v-else class="ui-tree__toggle ui-tree__toggle--spacer" aria-hidden="true" />

      <div class="ui-tree__content">
        <slot
          name="node"
          :node="node"
          :expanded="(node.children?.length ?? 0) > 0 && props.expandedSet.has(node.id)"
          :selected="props.selectedSet.has(node.id)"
          :level="props.level"
          :has-children="(node.children?.length ?? 0) > 0"
        >
          <span class="ui-tree__label">{{ node.label }}</span>
          <span v-if="node.description" class="ui-tree__description">{{ node.description }}</span>
        </slot>
      </div>
    </div>

    <!-- biome-ignore lint/a11y/useSemanticElements: WAI-ARIA TreeView nested branches use role="group", not form <fieldset>. -->
    <div
      v-if="(node.children?.length ?? 0) > 0 && props.expandedSet.has(node.id)"
      class="ui-tree__group"
      role="group"
    >
      <TreeBranch
        :nodes="node.children ?? []"
        :level="props.level + 1"
        :expanded-set="props.expandedSet"
        :selected-set="props.selectedSet"
        :active-id="props.activeId"
        :selection-mode="props.selectionMode"
        :disabled="props.disabled"
        :item-dom-id="props.itemDomId"
        :on-focus-item="props.onFocusItem"
        :on-toggle-expand="props.onToggleExpand"
        :on-select-or-toggle="props.onSelectOrToggle"
        :on-item-key-down="props.onItemKeyDown"
        :on-item-pointer-down="props.onItemPointerDown"
        :on-item-blur="props.onItemBlur"
      >
        <template #node="slotProps">
          <slot name="node" v-bind="slotProps" />
        </template>
      </TreeBranch>
    </div>
  </div>
</template>
