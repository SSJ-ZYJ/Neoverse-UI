<script setup lang="ts">
import { UiAppShell, UiCard, UiInput } from '@neoverse-ui/vue';
import { ref, useId } from 'vue';
import { type Locale, localize } from '../../content/locale';
import { shellCopy as copy } from '../../fixtures/app-shell';

const props = defineProps<{ locale: Locale }>();
// biome-ignore lint/correctness/useHookAtTopLevel: Vue composables belong at <script setup> top level; the playground's React dependency makes Biome apply React hook rules here.
const id = useId();
const draft = ref('');
const t = (key: keyof typeof copy) => localize(copy[key], props.locale);
</script>

<template>
  <UiAppShell data-contract-app-shell :gap="3">
    <template #header>
      <h4 class="text-title-sm font-title text-primary">{{ t('title') }}</h4>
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
      <UiInput v-model="draft" :aria-label="t('label')" />
    </UiCard>
    <template #aside>
      <UiCard class="grid gap-2">
        <h5 class="text-label font-label text-primary">{{ t('aside') }}</h5>
        <p class="text-body-sm text-secondary">{{ t('milestone') }}</p>
      </UiCard>
    </template>
    <template #footer>
      <p class="text-caption text-secondary">{{ t('footer') }}</p>
    </template>
  </UiAppShell>
</template>
