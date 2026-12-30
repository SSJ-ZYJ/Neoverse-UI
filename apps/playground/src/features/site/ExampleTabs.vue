<script setup lang="ts">
import { UiAction, UiIconButton, UiTabs } from '@neoverse-ui/vue';
import { computed, ref, useId as vueId } from 'vue';
import { type Locale, localized } from '../../content/playground-content';
import type { Adapter } from '../usage/example-route';
import FrameworkSwitch from '../usage/FrameworkSwitch.vue';
import type { Usage } from '../usage/usage';
import LabIcon from '../workspace/LabIcon.vue';
import LabQuickStart from '../workspace/LabQuickStart.vue';

const props = defineProps<{
  locale: Locale;
  inline?: boolean;
  example?: Usage | undefined;
  playground?: string;
}>();
const adapter = defineModel<Adapter>('adapter', { default: 'vue' });
const id = vueId();
const startOnCode = props.example && new URLSearchParams(location.search).get('view') === 'code';
const selected = ref(startOnCode ? 'code' : 'preview');
const visitedCode = ref(Boolean(startOnCode));
const destination = computed(() => {
  if (!props.playground || selected.value !== 'code') return props.playground;
  const url = new URL(props.playground, location.origin);
  url.searchParams.set('view', 'code');
  return `${url.pathname}${url.search}${url.hash}`;
});
const revision = ref(0);
const label = localized('Example view', '示例视图');
const preview = localized('Preview', '预览');
const code = localized('Code', '代码');
const reset = localized('Reset preview', '重置预览');
const open = localized('Open in Playground', '在 Playground 中打开');
const options = computed(() => [
  { id: `${id}-preview`, value: 'preview', label: preview[props.locale] },
  { id: `${id}-code`, value: 'code', label: code[props.locale] },
]);

function select(value: string) {
  selected.value = value;
  if (value === 'code') visitedCode.value = true;
}

function switchPreview(value: Adapter) {
  adapter.value = value;
  // CodeBlock selects its first file on mount. Only discard it for an external change.
  visitedCode.value = false;
}
</script>

<template>
  <template v-if="inline">
    <slot />
    <slot name="code" />
  </template>
  <section
    v-else
    class="example-tabs"
    :class="{ 'example-tabs--paired': example || $slots.code }"
    data-specimen-example
  >
    <div v-if="example || $slots.code" class="example-tabs__bar">
      <UiTabs
        class="basis-40"
        :model-value="selected"
        variant="underline"
        :options="options"
        v-bind="{ ariaLabel: label[locale] }"
        :panel-id="id"
        @update:model-value="select"
      />
      <FrameworkSwitch
        v-if="example && selected === 'preview'"
        :locale="locale"
        :model-value="adapter"
        @update:model-value="switchPreview"
      />
    </div>
    <div
      :id="id"
      :role="example || $slots.code ? 'tabpanel' : undefined"
      :aria-labelledby="example || $slots.code ? `${id}-${selected}` : undefined"
    >
      <div
        :key="revision"
        v-show="selected === 'preview'"
        class="example-tabs__preview"
        :data-adapter="example ? adapter : undefined"
      >
        <slot />
      </div>
      <div v-if="visitedCode" v-show="selected === 'code'" class="example-tabs__code">
        <LabQuickStart
          v-if="example"
          :locale="locale"
          :example="example"
          :initial-adapter="adapter"
          @framework="adapter = $event"
        />
        <slot v-else name="code" />
      </div>
    </div>
    <footer v-if="destination" class="example-tabs__footer">
      <div v-if="selected === 'preview'" class="library-tools">
        <slot name="material" />
        <UiIconButton
          size="sm"
          variant="ghost"
          surface="none"
          :label="reset[locale]"
          :title="reset[locale]"
          @click="revision++"
        >
          <LabIcon name="replay" />
        </UiIconButton>
      </div>
      <UiAction
        size="sm"
        variant="ghost"
        surface="none"
        :aria-label="open[locale]"
        :title="open[locale]"
        data-playground-link
        :href="destination"
      >
        Playground
        <template #trailing><LabIcon name="arrow-up-right" /></template>
      </UiAction>
    </footer>
  </section>
</template>
