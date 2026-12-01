<script setup lang="ts">
import { UiCard, UiTabs } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { type Locale, localize, localized } from '../../content/playground-content';

const props = defineProps<{ locale: Locale }>();
const title = localized('Tabs in a Solid scope', '实体材质下的 Tabs');
const samples = [
  { scope: 'inherited', label: localized('Inherited material', '继承材质') },
  { scope: 'glass', label: localized('Local Aurora Glass', '局部极光玻璃') },
] as const;
const options = computed(() => [
  { value: 'overview', label: localize(localized('Overview', '概览'), props.locale) },
  { value: 'activity', label: localize(localized('Activity', '活动'), props.locale) },
]);
</script>

<template>
  <div data-neoverse-material="solid">
    <UiCard class="grid gap-3">
      <h5 class="text-label font-label text-primary">{{ localize(title, props.locale) }}</h5>
      <div class="grid min-w-0 gap-3 sm:grid-cols-2">
        <div v-for="sample in samples" :key="sample.scope" class="grid min-w-0 gap-2">
          <p class="text-caption text-secondary">{{ localize(sample.label, props.locale) }}</p>
          <UiTabs
            :options="options"
            v-bind="{ ariaLabel: localize(sample.label, props.locale) }"
            :data-neoverse-material="sample.scope === 'glass' ? 'glass' : undefined"
            :data-specimen-material-tabs="sample.scope"
          />
        </div>
      </div>
    </UiCard>
  </div>
</template>
