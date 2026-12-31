<script setup lang="ts">
import { UiCodeBlock, UiTabs } from '@neoverse-ui/vue';
import { useId as vueId } from 'vue';
import { type Locale, localized } from '../../content/playground-content';
import type { Adapter } from '../usage/example-route';
import type { Draft } from './drafts';

const props = defineProps<{ draft: Draft; locale: Locale }>();
const emit = defineEmits<{ file: [value: Adapter] }>();
const panel = vueId();
const fileLabel = localized('Source file', '源文件');
const files = [
  { id: `${panel}-vue`, value: 'vue', label: 'App.vue' },
  { id: `${panel}-react`, value: 'react', label: 'App.tsx' },
];
function editSource(event: Event) {
  if (!(event.target instanceof HTMLTextAreaElement)) return;
  // Attribute offsets from the previous parse are no longer valid.
  props.draft.components = [];
  props.draft.source = event.target.value;
}
const copy = localized('Copy source', '复制源码');
const copied = localized('Copied', '已复制');
const edit = localized('Edit source', '编辑源码');
</script>

<template>
  <div class="playground-source">
    <UiTabs
      variant="underline"
      :model-value="draft.adapter"
      :options="files"
      :panel-id="panel"
      v-bind="{ ariaLabel: fileLabel[locale] }"
      @update:model-value="emit('file', $event === 'react' ? 'react' : 'vue')"
    />
    <p v-if="draft.error" role="alert" class="playground-source__error text-body-sm">
      {{ draft.error }}
    </p>
    <UiCodeBlock
      :key="draft.filename"
      :id="panel"
      role="tabpanel"
      :aria-labelledby="`${panel}-${draft.adapter}`"
      :code="draft.source"
      :copy-label="copy[locale]"
      :copied-label="copied[locale]"
      :show-line-numbers="false"
    >
      <textarea
        :value="draft.source"
        @input="editSource"
        class="playground-source__editor"
        :aria-label="`${edit[locale]} ${draft.filename}`"
        :aria-invalid="Boolean(draft.error)"
        spellcheck="false"
        autocorrect="off"
        autocapitalize="off"
        autocomplete="off"
        rows="12"
        wrap="soft"
      />
    </UiCodeBlock>
  </div>
</template>
