<script setup lang="ts">
import { attachLayoutReflow } from '@neoverse-ui/motion';
import {
  bindElementScrollbars,
  closeModalWithMotion,
  filterCommandItems,
} from '@neoverse-ui/overlay-runtime';
import { getSurfaceClass } from '@neoverse-ui/tokens';
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
  watchPostEffect,
} from 'vue';
import type { CommandItem, CommandProps } from '../../types';
import InputEditor from '../motion/InputEditor.vue';

const overlaySurfaceClass = getSurfaceClass('auto', 'overlay');

const props = withDefaults(defineProps<CommandProps>(), {
  open: undefined,
  defaultOpen: false,
  placeholder: 'Search commands',
  emptyLabel: 'No matching commands',
  ariaLabel: 'Command palette',
  closeLabel: 'Close command palette',
});
const emit = defineEmits<{
  'update:open': [value: boolean];
  select: [item: CommandItem];
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);
const listRef = ref<HTMLElement | null>(null);
let stopReflow: (() => void) | undefined;
const internalOpen = ref(props.defaultOpen);
const resolvedOpen = computed(() => props.open ?? internalOpen.value);
const query = ref('');
const activeIndex = ref(-1);
const listboxId = `${useId()}-command-listbox`;

const filtered = computed(() => filterCommandItems(props.items, query.value, props.filterItem));
const activeId = computed(() =>
  activeIndex.value >= 0 ? `${listboxId}-option-${activeIndex.value}` : undefined,
);

watchPostEffect((onCleanup) => {
  if (resolvedOpen.value && listRef.value)
    onCleanup(bindElementScrollbars(listRef.value, 'vertical'));
});

function setOpen(value: boolean) {
  if (props.open === undefined) internalOpen.value = value;
  emit('update:open', value);
}

function syncDialog(value: boolean) {
  const dialog = dialogRef.value;
  if (dialog === null) return;
  if (value) {
    if (!dialog.open) {
      query.value = '';
      activeIndex.value = props.items.findIndex((item) => !item.disabled);
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      const list = listRef.value;
      if (list) {
        stopReflow?.();
        list.scrollTop = 0;
        stopReflow = attachLayoutReflow(list, list, '*');
      }
    }
    inputRef.value?.focus({ preventScroll: true });
  } else if (dialog.open) {
    return closeModalWithMotion(dialog, panelRef.value ?? dialog);
  }
}

function requestClose() {
  if (!resolvedOpen.value) return;
  setOpen(false);
}

function onNativeClose() {
  if (dialogRef.value?.open) return;
  stopReflow?.();
  stopReflow = undefined;
  query.value = '';
  if (resolvedOpen.value) setOpen(false);
}

function onBackdropClick(event: MouseEvent) {
  if (event.target === dialogRef.value) requestClose();
}

function select(item: CommandItem) {
  if (item.disabled) return;
  emit('select', item);
  requestClose();
}

function firstEnabled(start: number, direction: 1 | -1) {
  if (filtered.value.length === 0) return -1;
  let index = start;
  for (let step = 0; step < filtered.value.length; step += 1) {
    index = (index + direction + filtered.value.length) % filtered.value.length;
    const item = filtered.value[index];
    if (item !== undefined && !item.disabled) return index;
  }
  return -1;
}

function scrollActiveIntoView() {
  void nextTick().then(() => {
    document.getElementById(activeId.value ?? '')?.scrollIntoView({ block: 'nearest' });
  });
}

function moveActive(direction: 1 | -1) {
  const next = firstEnabled(activeIndex.value, direction);
  if (next >= 0) {
    activeIndex.value = next;
    scrollActiveIntoView();
  }
}

function onQueryInput(event: Event) {
  if (listRef.value) listRef.value.scrollTop = 0;
  query.value = (event.target as HTMLInputElement).value;
  activeIndex.value = firstEnabled(-1, 1);
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    moveActive(1);
    return;
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    moveActive(-1);
    return;
  }
  if (event.key === 'Enter') {
    const item = filtered.value[activeIndex.value];
    if (item !== undefined && !item.disabled) {
      event.preventDefault();
      select(item);
    }
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    requestClose();
  }
}

watch(
  resolvedOpen,
  (value, _, onCleanup) => {
    const cancelClose = syncDialog(value);
    if (cancelClose) onCleanup(cancelClose);
  },
  { flush: 'post' },
);

onMounted(() => {
  syncDialog(resolvedOpen.value);
});

onBeforeUnmount(() => {
  stopReflow?.();
  const dialog = dialogRef.value;
  if (dialog?.open) dialog.close();
});
</script>

<template>
  <dialog
    ref="dialogRef"
    class="ui-command"
    data-neoverse-glass-occluder="topmost"
    :aria-label="props.ariaLabel"
    @cancel.prevent="requestClose"
    @close="onNativeClose"
    @click="onBackdropClick"
    @keydown.esc.self.prevent="requestClose"
  >
    <div ref="panelRef" class="ui-command__panel" :class="overlaySurfaceClass">
      <div class="ui-command__search">
        <svg class="ui-command__search-glyph" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="6" />
          <path d="m16 16 4 4" />
        </svg>
        <InputEditor v-slot="{ bindInput }">
          <input
            ref="inputRef"
            v-bind="bindInput()"
            class="ui-command__input"
            type="text"
            role="combobox"
            autocomplete="off"
            spellcheck="false"
            :placeholder="props.placeholder"
            :value="query"
            :aria-expanded="resolvedOpen"
            :aria-controls="listboxId"
            :aria-activedescendant="activeId"
            :aria-autocomplete="'list'"
            @input="onQueryInput"
            @keydown="onKeydown"
          >
        </InputEditor>
        <button
          class="ui-command__close"
          type="button"
          :aria-label="props.closeLabel"
          :title="props.closeLabel"
          @click="requestClose"
        >
          <svg class="ui-command__close-glyph" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <div ref="listRef" :id="listboxId" class="ui-command__list" role="listbox">
        <template v-for="(item, index) in filtered" :key="item.id">
          <div
            v-if="item.group && item.group !== filtered[index - 1]?.group"
            class="ui-command__group-label"
            aria-hidden="true"
          >
            {{ item.group }}
          </div>
          <button
            :id="`${listboxId}-option-${index}`"
            class="ui-command__option"
            type="button"
            role="option"
            tabindex="-1"
            :aria-selected="index === activeIndex"
            :data-active="index === activeIndex ? '' : undefined"
            :data-group-start="!item.group && filtered[index - 1]?.group ? '' : undefined"
            :disabled="item.disabled"
            @mousedown.prevent
            @click="select(item)"
          >
            <span class="ui-command__option-copy">
              <span class="ui-command__option-label">{{ item.label }}</span>
              <span v-if="item.description" class="ui-command__option-description">{{
                item.description
              }}</span>
            </span>
            <span v-if="item.shortcut" class="ui-command__shortcut">{{ item.shortcut }}</span>
          </button>
        </template>
        <p v-if="filtered.length === 0" class="ui-command__empty">{{ props.emptyLabel }}</p>
      </div>
    </div>
  </dialog>
</template>
