<script setup lang="ts">
import { type InputCaret, syncCaretFlight, syncInputCaret } from '@neoverse-ui/motion';
import {
  computed,
  type InputHTMLAttributes,
  mergeProps,
  onBeforeUnmount,
  ref,
  shallowRef,
  type VNodeChild,
  watch,
} from 'vue';
import { deferPointerFocus, watchCaretSelection } from './caret-motion';

defineProps<{ centered?: boolean }>();

// The slot owns the native input, including its ref, value and composition rules.
const glyph = ref<HTMLElement>();
const caret = shallowRef<InputCaret | null>(null);
const prefix = computed(() => caret.value?.text.slice(0, caret.value.index) ?? '');
const holding = ref(false);
let editor: HTMLInputElement | undefined;
let composing = false;
let pointerFocusing = false;
let cancelPointerFocus: (() => void) | undefined;
let stopSelectionWatch: (() => void) | undefined;
let holdTimer: ReturnType<typeof setTimeout> | undefined;

function syncCaret(event?: Event) {
  pointerFocusing = false;
  cancelPointerFocus?.();
  cancelPointerFocus = undefined;
  caret.value =
    editor && !composing && !editor.disabled && !editor.readOnly
      ? syncInputCaret(editor, caret.value, event)
      : null;
}

function holdCaret(event: Event) {
  syncCaret(event);
  if (!caret.value) return;
  holding.value = true;
  clearTimeout(holdTimer);
  holdTimer = setTimeout(() => {
    holding.value = false;
  }, 600);
}

function onFocus(event: FocusEvent) {
  editor = event.target as HTMLInputElement;
  stopSelectionWatch?.();
  stopSelectionWatch = watchCaretSelection(() => editor, syncCaret);
  if (pointerFocusing) cancelPointerFocus = deferPointerFocus(syncCaret);
  else syncCaret();
}

function onBlur() {
  stopSelectionWatch?.();
  stopSelectionWatch = undefined;
  clearTimeout(holdTimer);
  holding.value = false;
  composing = false;
  editor = undefined;
  syncCaret();
}

const listeners = {
  onPointerdown() {
    pointerFocusing = !editor;
  },
  onFocus,
  onBlur,
  onInput: holdCaret,
  onSelect: holdCaret,
  onClick: syncCaret,
  onKeydown(event: KeyboardEvent) {
    if (!composing && (editor?.type === 'email' || editor?.type === 'number')) syncCaret(event);
  },
  onKeyup: syncCaret,
  onScroll: syncCaret,
  onCompositionstart() {
    composing = true;
    syncCaret();
  },
  onCompositionend() {
    composing = false;
    syncCaret();
  },
} satisfies InputHTMLAttributes;

const slotProps = {
  bindInput(attrs?: Record<string, unknown>) {
    return attrs ? mergeProps(listeners, attrs) : listeners;
  },
};

// Keep the slot in its own render effect. A selection update in Firefox can arrive
// before `input`; patching :value from the caret render would undo the native edit.
type ControlSlot = (props: typeof slotProps) => VNodeChild;
const slots = defineSlots<{ default: ControlSlot }>();
function NativeInput({ render }: { render: ControlSlot }) {
  return render(slotProps);
}

// A controlled edit, step or option commit can change the text without an input event.
function onInputUpdated() {
  if (editor && !cancelPointerFocus) syncCaret();
}

onBeforeUnmount(onBlur);
watch(
  caret,
  (next, previous) => {
    if (next) syncCaretFlight(glyph.value, next.text, next.scroll !== previous?.scroll);
  },
  { flush: 'post' },
);
</script>

<template>
  <span class="ui-input-editor" :data-caret="caret ? 'overlay' : 'native'">
    <NativeInput :render="slots.default" @vue:updated="onInputUpdated" />
    <span
      v-if="caret"
      class="ui-input-caret"
      :class="{ 'ui-input-caret--holding': holding }"
      aria-hidden="true"
    >
      <span :style="{ transform: `translateX(${-caret.scroll}px)` }"
        ><span class="ui-input-caret__prefix">{{ prefix }}</span
        ><span ref="glyph" class="ui-input-caret__glyph"></span
        ><span v-if="centered" class="ui-input-caret__suffix">{{
          caret.text.slice(caret.index)
        }}</span></span
      >
    </span>
  </span>
</template>
