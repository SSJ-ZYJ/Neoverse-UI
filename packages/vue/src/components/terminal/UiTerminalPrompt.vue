<script setup lang="ts">
import { computed, onBeforeUnmount, onUpdated, ref, useAttrs, useId, watch } from 'vue';
import type { TerminalPromptProps, TerminalPromptSegment } from '../../types';
import UiSpinner from '../display/UiSpinner.vue';
import { deferPointerFocus, slideCaret, watchCaretSelection } from '../motion/caret-motion';
import TerminalPromptSegments from './TerminalPromptSegments.vue';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TerminalPromptProps>(), {
  type: 'text',
  symbol: '❯',
  segments: () => [],
  preset: 'tokyo-night',
  disabled: false,
  readonly: false,
  busy: false,
  error: false,
});
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
defineSlots<{
  context?: () => unknown;
  segment?: (props: { segment: TerminalPromptSegment }) => unknown;
}>();
const attrs = useAttrs();
const generatedId = useId();
const inputElement = ref<HTMLInputElement | null>(null);
const focused = ref(false);
const composing = ref(false);
const atEnd = ref(false);
const scrollOffset = ref(0);
const caretOffset = ref<number | null>(null);
const caretPrefix = ref('');
const caretHolding = ref(false);
let holdTimer: ReturnType<typeof setTimeout> | undefined;
let pointerFocusing = false;
let cancelPointerFocus: (() => void) | undefined;
let stopSelectionWatch: (() => void) | undefined;
const resolvedId = computed(
  () => props.id ?? (typeof attrs.id === 'string' ? attrs.id : generatedId),
);
const readOnly = computed(() => props.readonly || props.busy);
const forwardedAttrs = computed(() => {
  const { class: _class, style: _style, id: _id, ...rest } = attrs;
  if (props.busy) rest['aria-busy'] = true;
  return rest;
});
const value = computed({
  get: () => props.modelValue ?? '',
  set: (next: string) => emit('update:modelValue', next),
});
const suffix = computed(() => {
  const suggestion = props.suggestion ?? '';
  if (
    !focused.value ||
    !atEnd.value ||
    composing.value ||
    props.disabled ||
    readOnly.value ||
    props.type === 'password' ||
    !value.value ||
    !suggestion.startsWith(value.value)
  )
    return '';
  return suggestion.slice(value.value.length);
});
// The prompt draws its own breathing caret; every state that needs precise
// native editing keeps the browser caret instead.
const drawsCaret = computed(
  () =>
    focused.value &&
    !composing.value &&
    !props.disabled &&
    !readOnly.value &&
    props.type !== 'password' &&
    caretOffset.value !== null,
);
// Editing keeps the caret solid for one blink cycle before it breathes again.
function holdCaret() {
  if (!drawsCaret.value) return;
  caretHolding.value = true;
  clearTimeout(holdTimer);
  holdTimer = setTimeout(() => {
    caretHolding.value = false;
  }, 600);
}
function clearPointerFocus() {
  pointerFocusing = false;
  cancelPointerFocus?.();
  cancelPointerFocus = undefined;
}
watch(focused, (active) => {
  stopSelectionWatch?.();
  stopSelectionWatch = active
    ? watchCaretSelection(() => inputElement.value, syncEditor)
    : undefined;
});
onBeforeUnmount(() => {
  clearTimeout(holdTimer);
  clearPointerFocus();
  stopSelectionWatch?.();
});

function syncEditor() {
  clearPointerFocus();
  const editor = inputElement.value;
  atEnd.value =
    !!editor &&
    editor.selectionStart === editor.value.length &&
    editor.selectionEnd === editor.value.length;
  scrollOffset.value = editor?.scrollLeft ?? 0;
  const caret =
    editor && editor.selectionStart !== null && editor.selectionStart === editor.selectionEnd
      ? editor.selectionStart
      : null;
  caretOffset.value = caret;
  caretPrefix.value = editor && caret !== null ? editor.value.slice(0, caret) : '';
}
function onPointerDown() {
  if (!focused.value) pointerFocusing = true;
}
function onFocus() {
  focused.value = true;
  if (pointerFocusing) {
    cancelPointerFocus?.();
    cancelPointerFocus = deferPointerFocus(syncEditor);
  } else {
    syncEditor();
  }
}
function onBlur() {
  clearPointerFocus();
  focused.value = false;
  caretOffset.value = null;
}
watch(
  () => [props.modelValue, props.suggestion],
  () => {
    if (focused.value) syncEditor();
  },
  { flush: 'post' },
);
const caretGlyph = ref<HTMLElement>();
let caretLeft: number | null = null;
let caretScroll = 0;
let lastCaretPrefix = '';
// Run after the prompt commits its updated caret prefix to the DOM so typing
// and deletion always measure the freshly painted slot rather than the old one.
onUpdated(() => {
  const glyph = caretGlyph.value;
  if (!glyph) {
    if (caretLeft !== null) {
      caretLeft = slideCaret(null, caretLeft, false);
    }
    caretScroll = scrollOffset.value;
    lastCaretPrefix = '';
    return;
  }
  const domPrefix = glyph.previousElementSibling?.textContent ?? '';
  // Wait for the render that commits a newer caretPrefix before measuring;
  // otherwise caretLeft would record the stale position and flash back later.
  if (domPrefix !== caretPrefix.value) return;
  if (domPrefix === lastCaretPrefix && scrollOffset.value === caretScroll && caretLeft !== null) {
    return;
  }
  caretLeft = slideCaret(glyph, caretLeft, scrollOffset.value !== caretScroll);
  caretScroll = scrollOffset.value;
  lastCaretPrefix = domPrefix;
});

function focus() {
  inputElement.value?.focus();
}

defineExpose({ focus, inputElement });
</script>

<template>
  <div
    :class="['ui-terminal-prompt', attrs.class]"
    :style="attrs.style"
    :data-preset="props.preset"
    :data-error="props.error ? 'true' : 'false'"
    :data-disabled="props.disabled ? 'true' : 'false'"
    :data-caret="props.busy ? 'hidden' : drawsCaret ? 'overlay' : 'native'"
  >
    <div v-if="props.segments.length > 0 || $slots.context" class="ui-terminal-prompt__context">
      <slot name="context">
        <TerminalPromptSegments :segments="props.segments">
          <template v-if="$slots.segment" #segment="{ segment }">
            <slot name="segment" :segment="segment" />
          </template>
        </TerminalPromptSegments>
      </slot>
    </div>
    <label class="ui-terminal-prompt__entry" :for="resolvedId">
      <span class="ui-terminal-prompt__symbol" aria-hidden="true">{{ props.symbol }}</span>
      <span class="ui-terminal-prompt__input-wrap">
        <span v-if="suffix" class="ui-terminal-prompt__ghost" aria-hidden="true">
          <span :style="{ transform: `translateX(${-scrollOffset}px)` }"
            ><span class="ui-terminal-prompt__ghost-prefix">{{ value }}</span
            ><span class="ui-terminal-prompt__ghost-suffix">{{ suffix }}</span></span
          >
        </span>
        <input
          ref="inputElement"
          v-model="value"
          v-bind="forwardedAttrs"
          :id="resolvedId"
          class="ui-terminal-prompt__editor"
          :type="props.type"
          :disabled="props.disabled"
          :readonly="readOnly"
          :aria-label="props.label"
          :aria-invalid="props.error || undefined"
          :autocomplete="typeof attrs.autocomplete === 'string' ? attrs.autocomplete : 'off'"
          :autocapitalize="typeof attrs.autocapitalize === 'string' ? attrs.autocapitalize : 'off'"
          :spellcheck="attrs.spellcheck === true || attrs.spellcheck === 'true'"
          @pointerdown="onPointerDown"
          @focus="onFocus"
          @blur="onBlur"
          @input="
            syncEditor();
            holdCaret();
          "
          @select="
            syncEditor();
            holdCaret();
          "
          @click="syncEditor"
          @keyup="syncEditor"
          @scroll="syncEditor"
          @compositionstart="composing = true"
          @compositionend="
            composing = false;
            syncEditor();
          "
        >
        <UiSpinner
          v-if="props.busy"
          size="sm"
          class="ui-terminal-prompt__busy"
          aria-hidden="true"
        />
        <span
          v-if="drawsCaret"
          class="ui-terminal-prompt__caret"
          :class="{ 'ui-terminal-prompt__caret--holding': caretHolding }"
          aria-hidden="true"
        >
          <span :style="{ transform: `translateX(${-scrollOffset}px)` }"
            ><span class="ui-terminal-prompt__caret-prefix">{{ caretPrefix }}</span
            ><span ref="caretGlyph" class="ui-terminal-prompt__caret-glyph"></span></span
          >
        </span>
      </span>
    </label>
  </div>
</template>
