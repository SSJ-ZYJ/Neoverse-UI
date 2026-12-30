<script setup lang="ts">
import { UiButton, UiStack } from '@neoverse-ui/vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import type { Locale } from '../../content/locale';
import { vRails } from '../../runtime/scrollbars';
import { attachPresetLayoutMotion } from './preset-layout-motion';
import { type LayoutPreset, sampleSchema } from './schema/fixture';
import { parseLayoutSchema } from './schema/parse';
import { renderSchemaVue } from './schema/vue-registry';

const props = defineProps<{ locale: Locale }>();
const preset = ref<LayoutPreset>('columns');
const preview = ref<HTMLElement>();
let motion: ReturnType<typeof attachPresetLayoutMotion> | undefined;
onMounted(() => {
  if (preview.value)
    motion = attachPresetLayoutMotion(preview.value, '[data-schema-node="chapters"]');
});
onBeforeUnmount(() => motion?.dispose());

async function togglePreset() {
  motion?.capture();
  preset.value = preset.value === 'columns' ? 'stacked' : 'columns';
  await nextTick();
  motion?.reconcile();
}
const bookmarks = ref(0);
const actions = new Map([
  [
    'bookmark',
    () => {
      bookmarks.value += 1;
    },
  ],
]);
const source = computed(() => sampleSchema(preset.value, props.locale === 'zh'));
const layout = computed(() => parseLayoutSchema(source.value, actions));
const SchemaPreview = () => renderSchemaVue(layout.value.root, actions);
</script>

<template>
  <UiStack data-contract-layout-schema :gap="4" class="w-full min-w-0">
    <div class="flex flex-wrap items-center gap-3">
      <UiButton
        variant="secondary"
        data-schema-preset
        :aria-pressed="preset === 'stacked'"
        @click="togglePreset"
        >{{
          locale === 'zh' ? '切换单列' : 'Use one column'
        }}</UiButton
      >
      <p role="status" class="text-body-sm text-secondary" data-schema-status>
        {{ locale === 'zh' ? '收藏次数' : 'Bookmarks' }}: {{ bookmarks }}
      </p>
    </div>
    <div ref="preview" class="min-w-0">
      <div data-layout-preset-panel="preview" class="min-w-0">
        <SchemaPreview />
      </div>
    </div>
    <details class="min-w-0 text-body-sm text-secondary">
      <summary class="cursor-pointer">{{ locale === 'zh' ? '查看 JSON' : 'View JSON' }}</summary>
      <pre v-rails:both class="max-w-full overflow-auto"><code>{{ source }}</code></pre>
    </details>
  </UiStack>
</template>
