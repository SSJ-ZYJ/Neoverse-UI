<script setup lang="ts">
import { attachLayoutSizeMotion, attachSelectionIndicator } from '@neoverse-ui/motion';
import { bindElementScrollbars } from '@neoverse-ui/overlay-runtime';
import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  useId,
  type VNode,
  watch,
  watchPostEffect,
} from 'vue';
import type { CodeBlockProps, CodeBlockVariant } from '../../types';

const props = withDefaults(defineProps<CodeBlockProps>(), {
  code: '',
  appearance: 'inline',
  languageLabel: 'Code language',
  showLineNumbers: false,
  highlight: () => [],
  startLine: 1,
  wrap: false,
  collapsible: false,
  copyable: true,
  copyLabel: 'Copy code',
  copiedLabel: 'Copied',
  expandLabel: 'Expand code',
  collapseLabel: 'Collapse code',
});
const slots = defineSlots<{
  default?: () => VNode[];
  variant?: (props: CodeBlockVariant) => VNode[];
  'language-icon'?: (props: { language: string }) => VNode[];
}>();
const codeId = useId();
const preRef = ref<HTMLElement | null>(null);
const tablistRef = ref<HTMLElement | null>(null);
const tabIndicatorRef = ref<HTMLElement | null>(null);
const selectedLanguage = ref<string>();
const expanded = ref(!props.collapsible);
const copied = ref(false);
let copiedTimer: ReturnType<typeof setTimeout> | undefined;
let copyVersion = 0;

watchPostEffect((onCleanup) => {
  if (preRef.value && (!props.collapsible || expanded.value)) {
    onCleanup(bindElementScrollbars(preRef.value));
  }
});

watchPostEffect((onCleanup) => {
  const root = preRef.value?.parentElement;
  if (props.collapsible && root) {
    onCleanup(
      attachLayoutSizeMotion(root, {
        targets: 'pre[data-neoverse-size-motion]',
        attributes: ['data-collapsed'],
      }),
    );
  }
});

const activeVariant = computed(
  () =>
    props.variants?.find((variant) => variant.language === selectedLanguage.value) ??
    props.variants?.[0],
);
const activeCode = computed(() => activeVariant.value?.code ?? props.code);
const activeLanguage = computed(() => activeVariant.value?.language ?? props.language);
const hasVariants = computed(() => (props.variants?.length ?? 0) > 1);
const stacked = computed(() => props.appearance === 'stacked' && hasVariants.value);

watchPostEffect((onCleanup) => {
  const track = tablistRef.value;
  const indicator = tabIndicatorRef.value;
  if (track && indicator) {
    onCleanup(attachSelectionIndicator(track, indicator, '[role="tab"][aria-selected="true"]'));
  }
});

const activeVariantIndex = computed(() => {
  const index =
    props.variants?.findIndex((variant) => variant.language === activeVariant.value?.language) ??
    -1;
  return Math.max(0, index);
});

async function onTabKeydown(event: KeyboardEvent, index: number) {
  const variants = props.variants;
  if (variants === undefined || variants.length < 2) return;
  let next: number;
  switch (event.key) {
    case 'ArrowRight':
      next = (index + 1) % variants.length;
      break;
    case 'ArrowLeft':
      next = (index - 1 + variants.length) % variants.length;
      break;
    case 'Home':
      next = 0;
      break;
    case 'End':
      next = variants.length - 1;
      break;
    default:
      return;
  }
  event.preventDefault();
  const nextVariant = variants[next];
  if (nextVariant === undefined) return;
  selectedLanguage.value = nextVariant.language;
  const tablist = (event.currentTarget as HTMLElement).closest('[role="tablist"]');
  await nextTick();
  const tabs = tablist?.querySelectorAll<HTMLElement>('[role="tab"]');
  tabs?.[next]?.focus();
}

watch([activeLanguage, activeCode], () => {
  copyVersion += 1;
  clearTimeout(copiedTimer);
  copied.value = false;
});

// biome-ignore lint/correctness/noUnusedVariables: consumed by the template v-for.
const lines = computed(() => activeCode.value.replace(/\n$/, '').split('\n'));
// biome-ignore lint/correctness/noUnusedVariables: consumed by the template line class.
const highlighted = computed(() => new Set(props.highlight));
// biome-ignore lint/correctness/noUnusedVariables: consumed by the template code style binding.
const codeStyle = computed(() =>
  props.showLineNumbers && props.startLine > 1
    ? { counterReset: `neoverse-code-line ${props.startLine - 1}` }
    : undefined,
);

async function copy() {
  const version = ++copyVersion;
  const text = activeVariant.value
    ? activeCode.value
    : props.code || (slots.default ? preRef.value?.textContent || '' : '');
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    if (version !== copyVersion) return;
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.append(helper);
    helper.select();
    document.execCommand('copy');
    helper.remove();
  }
  if (version !== copyVersion) return;
  copied.value = true;
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => {
    copied.value = false;
  }, 1600);
}

onBeforeUnmount(() => {
  copyVersion += 1;
  clearTimeout(copiedTimer);
});
</script>

<template>
  <figure
    class="neoverse-code-block ui-code-block"
    data-code-block
    :data-appearance="stacked ? 'stacked' : undefined"
    :data-line-numbers="props.showLineNumbers ? '' : undefined"
    :data-wrap="props.wrap ? '' : undefined"
    :data-collapsed="props.collapsible && !expanded ? '' : undefined"
  >
    <figcaption
      v-if="props.title || activeLanguage || activeVariant || props.copyable"
      class="neoverse-code-block__header"
    >
      <span v-if="props.title" class="neoverse-code-block__title">{{ props.title }}</span>
      <div class="ui-code-block__meta">
        <div
          v-if="hasVariants"
          ref="tablistRef"
          class="ui-code-block__language-tabs"
          role="tablist"
          :aria-label="props.languageLabel"
        >
          <span
            ref="tabIndicatorRef"
            class="ui-code-block__tab-indicator"
            aria-hidden="true"
            data-ready="false"
          ></span>
          <button
            v-for="(variant, index) in props.variants"
            :id="`${codeId}-tab-${index}`"
            :key="variant.language"
            class="ui-code-block__language-tab"
            type="button"
            role="tab"
            :aria-selected="activeVariant?.language === variant.language"
            :aria-controls="codeId"
            :tabindex="activeVariant?.language === variant.language ? 0 : -1"
            @click="selectedLanguage = variant.language"
            @keydown="onTabKeydown($event, index)"
          >
            <span class="ui-code-block__language-mark" aria-hidden="true">
              <slot name="language-icon" :language="variant.language">
                <span
                  class="ui-code-block__language-icon"
                  :data-language-icon="variant.language.trim().toLowerCase()"
                ></span>
              </slot>
            </span>
            <span>{{ variant.label ?? variant.language }}</span>
          </button>
        </div>
        <span v-else-if="activeLanguage || activeVariant" class="ui-code-block__language-badge">
          <span class="ui-code-block__language-mark" aria-hidden="true">
            <slot name="language-icon" :language="activeLanguage ?? ''">
              <span
                class="ui-code-block__language-icon"
                :data-language-icon="activeLanguage?.trim().toLowerCase()"
              ></span>
            </slot>
          </span>
          <span class="neoverse-code-block__language">
            {{ activeVariant?.label ?? activeLanguage }}
          </span>
        </span>
        <button
          v-if="props.copyable"
          class="ui-code-block__copy"
          type="button"
          :aria-label="copied ? props.copiedLabel : props.copyLabel"
          :title="copied ? props.copiedLabel : props.copyLabel"
          :data-copied="copied ? '' : undefined"
          @click="copy"
        >
          <span class="ui-code-block__copy-status" role="status">{{
            copied ? props.copiedLabel : ''
          }}</span>
          <svg class="ui-code-block__copy-glyph" viewBox="0 0 24 24" aria-hidden="true">
            <g>
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <polyline points="5 15 5 5 5.6 3.6 7 3 17 3" />
            </g>
            <path d="m5 12 4 4L19 6" pathLength="1" />
          </svg>
        </button>
      </div>
    </figcaption>

    <pre
      ref="preRef"
      :id="props.collapsible || hasVariants ? codeId : undefined"
      :role="hasVariants ? 'tabpanel' : undefined"
      :aria-labelledby="hasVariants ? `${codeId}-tab-${activeVariantIndex}` : undefined"
      :tabindex="hasVariants ? 0 : undefined"
      :data-neoverse-size-motion="props.collapsible ? '' : undefined"
      :data-language="activeLanguage"
      :style="props.maxHeight ? { maxHeight: props.maxHeight } : undefined"
    ><code :style="codeStyle"><slot
          v-if="activeVariant && $slots.variant"
          name="variant"
          v-bind="activeVariant"
        /><slot v-else-if="!activeVariant && $slots.default" /><template v-else><span
            v-for="(line, index) in lines"
            :key="index"
            class="line"
            :class="{ highlighted: highlighted.has(props.startLine + index) }"
          >{{ line || '\u00a0' }}</span></template></code></pre>

    <button
      v-if="props.collapsible"
      class="ui-code-block__toggle"
      type="button"
      :aria-controls="codeId"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      {{ expanded ? props.collapseLabel : props.expandLabel }}
      <svg
        class="ui-code-block__toggle-glyph"
        viewBox="0 0 24 24"
        aria-hidden="true"
        :style="{ transform: expanded ? 'rotate(180deg)' : undefined }"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
  </figure>
</template>
