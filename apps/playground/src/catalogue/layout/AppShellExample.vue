<script setup lang="ts">
import { UiAppShell, UiButton, UiCard, UiInput } from '@neoverse-ui/vue';
import { nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue';
import { type Locale, localize } from '../../content/locale';
import { shellCopy as copy } from '../../fixtures/app-shell';
import { attachPresetLayoutMotion } from './preset-layout-motion';
import './layout-demo.css';

const props = defineProps<{ locale: Locale }>();
// biome-ignore lint/correctness/useHookAtTopLevel: Vue composables belong at <script setup> top level; the playground's React dependency makes Biome apply React hook rules here.
const id = useId();
const draft = ref('');
const stacked = ref(false);
const preview = ref<HTMLElement>();
let motion: ReturnType<typeof attachPresetLayoutMotion> | undefined;
onMounted(() => {
  if (preview.value) motion = attachPresetLayoutMotion(preview.value, '.ui-app-shell__body');
});
onBeforeUnmount(() => motion?.dispose());

async function togglePlacement() {
  motion?.capture();
  stacked.value = !stacked.value;
  await nextTick();
  motion?.reconcile();
}
const t = (key: keyof typeof copy) => localize(copy[key], props.locale);
</script>

<template>
  <div ref="preview" class="w-full min-w-0">
    <UiAppShell
      data-layout-preset-panel="preview"
      data-contract-app-shell
      class="layout-demo-shell layout-demo-panel"
      :gap="3"
      :sidebar-placement="stacked ? 'stack' : 'auto'"
      :aside-placement="stacked ? 'stack' : 'auto'"
    >
      <template #header>
        <div class="layout-demo-toolbar">
          <h4 class="text-title-sm font-title text-primary">{{ t('title') }}</h4>
          <UiButton
            variant="secondary"
            data-shell-preset
            :aria-pressed="stacked"
            @click="togglePlacement"
          >
            {{ t('stack') }}
          </UiButton>
        </div>
      </template>
      <template #sidebar>
        <UiCard class="grid gap-2" :aria-label="t('navigation')">
          <h5 class="text-label font-label text-primary">{{ t('navigation') }}</h5>
          <a :href="`#${id}-task`" class="text-body-sm text-accent-primary">{{ t('overview') }}</a>
        </UiCard>
      </template>
      <UiCard :id="`${id}-task`" class="grid gap-3">
        <h5 class="text-title-sm font-title text-primary">{{ t('task') }}</h5>
        <p class="text-caption text-secondary">{{ t('hint') }}</p>
        <UiInput v-model="draft" :aria-label="t('label')" :placeholder="t('label')" />
      </UiCard>
      <template #aside>
        <UiCard class="grid gap-2">
          <h5 class="text-label font-label text-primary">{{ t('aside') }}</h5>
          <p class="text-body-sm text-secondary">{{ t('milestone') }}</p>
        </UiCard>
      </template>
    </UiAppShell>
  </div>
</template>
