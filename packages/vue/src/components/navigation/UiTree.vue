<script setup lang="ts">
import { focusElement, markPointerModality } from '@neoverse-ui/overlay-runtime';
import {
  expandTreeSiblings,
  findTreeTypeaheadMatch,
  flattenVisibleTree,
  toggleTreeExpanded,
  toggleTreeSelection,
} from '@neoverse-ui/tokens';
import { computed, nextTick, ref, useAttrs, useId, watch } from 'vue';
import type { TreeNode, TreeProps } from '../../types/expansion';
import TreeBranch from './TreeBranch.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TreeProps>(), {
  selectionMode: 'single',
  defaultExpandedIds: () => [],
  defaultSelectedIds: () => [],
  showLines: false,
  disabled: false,
  ariaLabel: 'Tree',
});

const emit = defineEmits<{
  'update:expandedIds': [ids: string[]];
  'update:selectedIds': [ids: string[]];
  expand: [payload: { id: string; expanded: boolean; ids: string[] }];
  select: [payload: { id: string; selected: boolean; ids: string[] }];
}>();

const attrs = useAttrs();
const treeId = useId();
const rootRef = ref<HTMLDivElement | null>(null);

const internalExpanded = ref<string[]>([...props.defaultExpandedIds]);
const internalSelected = ref<string[]>([...props.defaultSelectedIds]);
const activeId = ref<string | null>(null);

const expandedIds = computed(() =>
  props.expandedIds !== undefined ? [...props.expandedIds] : internalExpanded.value,
);
const selectedIds = computed(() =>
  props.selectedIds !== undefined ? [...props.selectedIds] : internalSelected.value,
);
const expandedSet = computed(() => new Set(expandedIds.value));
const selectedSet = computed(() => new Set(selectedIds.value));
const visibleNodes = computed(() => flattenVisibleTree(props.items, expandedSet.value));
const visibleMap = computed(() => new Map(visibleNodes.value.map((entry) => [entry.id, entry])));

const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});

watch(
  visibleNodes,
  (list) => {
    if (list.length === 0) {
      activeId.value = null;
      return;
    }
    if (activeId.value === null || !list.some((item) => item.id === activeId.value)) {
      const firstFocusable = list.find((item) => !item.disabled) ?? list[0];
      activeId.value = firstFocusable?.id ?? null;
    }
  },
  { immediate: true },
);

function itemDomId(id: string): string {
  return `${treeId}-item-${id}`;
}

function focusItem(id: string): void {
  activeId.value = id;
  void nextTick().then(() => {
    const target = rootRef.value?.ownerDocument.getElementById(itemDomId(id));
    if (target) focusElement(target);
  });
}

function setExpanded(id: string, nextExpanded?: boolean): void {
  if (props.disabled) return;
  const entry = visibleMap.value.get(id);
  if (entry?.disabled) return;
  const next = toggleTreeExpanded(expandedIds.value, id, nextExpanded);
  const isNowExpanded = next.includes(id);
  if (props.expandedIds === undefined) {
    internalExpanded.value = next;
  }
  emit('update:expandedIds', next);
  emit('expand', { id, expanded: isNowExpanded, ids: next });
}

function setSelected(id: string): void {
  if (props.disabled || props.selectionMode === 'none') return;
  const entry = visibleMap.value.get(id);
  if (entry?.disabled) return;
  const next = toggleTreeSelection(selectedIds.value, id, props.selectionMode);
  const isNowSelected = next.includes(id);
  if (props.selectedIds === undefined) {
    internalSelected.value = next;
  }
  emit('update:selectedIds', next);
  emit('select', { id, selected: isNowSelected, ids: next });
}

function handleToggleExpand(id: string): void {
  activeId.value = id;
  setExpanded(id);
}

function handleSelectOrToggle(node: TreeNode, hasChildren: boolean): void {
  activeId.value = node.id;
  if (props.disabled || node.disabled) return;
  if (props.selectionMode === 'none') {
    if (hasChildren) setExpanded(node.id);
  } else {
    setSelected(node.id);
  }
}

function onPointerDownItem(event: PointerEvent): void {
  const item = event.currentTarget as HTMLElement;
  item.dataset.neoverseFocusOrigin = 'pointer';
  markPointerModality(item.ownerDocument);
}

function onBlurItem(event: FocusEvent): void {
  delete (event.currentTarget as HTMLElement).dataset.neoverseFocusOrigin;
}

function onKeyDown(event: KeyboardEvent, id: string): void {
  if (event.target !== event.currentTarget) return;
  const list = visibleNodes.value;
  const currentIndex = list.findIndex((item) => item.id === id);
  const current = list[currentIndex];
  if (!current) return;

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    const next = list[currentIndex + 1];
    if (next) focusItem(next.id);
    return;
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    const prev = list[currentIndex - 1];
    if (prev) focusItem(prev.id);
    return;
  }
  if (event.key === 'Home') {
    event.preventDefault();
    if (list[0]) focusItem(list[0].id);
    return;
  }
  if (event.key === 'End') {
    event.preventDefault();
    const last = list.at(-1);
    if (last) focusItem(last.id);
    return;
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    if (current.hasChildren && !current.disabled && !props.disabled) {
      if (!current.expanded) {
        setExpanded(current.id, true);
      } else {
        const firstChild = list[currentIndex + 1];
        if (firstChild && firstChild.parentId === current.id) focusItem(firstChild.id);
      }
    }
    return;
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    if (current.hasChildren && current.expanded && !current.disabled && !props.disabled) {
      setExpanded(current.id, false);
    } else if (current.parentId !== null) {
      focusItem(current.parentId);
    }
    return;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (props.disabled || current.disabled) return;
    if (props.selectionMode === 'none') {
      if (current.hasChildren) setExpanded(current.id);
    } else {
      setSelected(current.id);
    }
    return;
  }
  if (event.key === '*') {
    event.preventDefault();
    if (props.disabled) return;
    const next = expandTreeSiblings(props.items, expandedIds.value, current.id);
    if (props.expandedIds === undefined) internalExpanded.value = next;
    emit('update:expandedIds', next);
    emit('expand', { id: current.id, expanded: true, ids: next });
    return;
  }
  if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const match = findTreeTypeaheadMatch(list, current.id, event.key);
    if (match) {
      event.preventDefault();
      focusItem(match.id);
    }
  }
}
</script>

<template>
  <div
    ref="rootRef"
    v-bind="forwardedAttrs"
    role="tree"
    :aria-label="props.ariaLabel"
    :aria-multiselectable="props.selectionMode === 'multiple' ? 'true' : undefined"
    :aria-disabled="props.disabled ? 'true' : undefined"
    :class="['ui-tree', { 'ui-tree--lines': props.showLines }, attrs.class]"
    :style="attrs.style"
  >
    <TreeBranch
      :nodes="props.items"
      :level="1"
      :expanded-set="expandedSet"
      :selected-set="selectedSet"
      :active-id="activeId"
      :selection-mode="props.selectionMode"
      :disabled="props.disabled"
      :item-dom-id="itemDomId"
      :on-focus-item="(id) => (activeId = id)"
      :on-toggle-expand="handleToggleExpand"
      :on-select-or-toggle="handleSelectOrToggle"
      :on-item-key-down="onKeyDown"
      :on-item-pointer-down="onPointerDownItem"
      :on-item-blur="onBlurItem"
    >
      <template #node="slotProps">
        <slot name="node" v-bind="slotProps">
          <span class="ui-tree__label">{{ slotProps.node.label }}</span>
          <span v-if="slotProps.node.description" class="ui-tree__description">
            {{ slotProps.node.description }}
          </span>
        </slot>
      </template>
    </TreeBranch>
  </div>
</template>
