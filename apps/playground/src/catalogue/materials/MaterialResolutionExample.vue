<script setup lang="ts">
import { UiButton, UiCard, UiControlSurface, UiSurface, UiTable } from '@neoverse-ui/vue';
import { ref } from 'vue';
import { localize, localized } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';

const props = defineProps<LabModuleProps>();
const paused = ref(false);
const selected = ref('React');
const runtimes = ['Vue', 'Tailwind', 'React'];
const copy = {
  title: localized('Material resolution', '材质解析'),
  panel: localized('Panel', '表面'),
  controls: localized('Grouped controls', '成组控件'),
  button: localized('Continue', '继续'),
  borrowed: localized('Borrow Glass ancestry', '借用上层极光玻璃'),
  sampling: localized('Pause header sampling', '暂停页头背景采样'),
  releases: localized('Release checks', '发布检查'),
  runtime: localized('Runtime', '运行时'),
  details: localized('Inspect', '查看'),
} as const;
</script>

<template>
  <section class="grid gap-3 p-4 scroll-mt-24" aria-labelledby="materials-resolution-title">
    <h3 id="materials-resolution-title" class="text-subtitle font-heading text-primary">
      {{ localize(copy.title, props.locale) }}
    </h3>
    <div class="grid gap-3">
      <div class="flex flex-wrap items-center gap-3">
        <UiCard data-contract-material="card">
          {{ localize(copy.panel, props.locale) }}
          <UiSurface surface="glass-subtle" glass-nesting="inherit" data-contract-material="borrow">
            {{ localize(copy.borrowed, props.locale) }}
          </UiSurface>
        </UiCard>
        <UiControlSurface
          data-contract-material="group"
          :aria-label="localize(copy.controls, props.locale)"
        >
          <UiButton data-contract-material="button">{{
            localize(copy.button, props.locale)
          }}</UiButton>
        </UiControlSurface>
      </div>
      <UiSurface
        as="header"
        surface="auto"
        class="flex flex-wrap items-center justify-between gap-2 p-3"
        data-contract-material="chrome"
        :data-neoverse-glass-sampling="paused ? 'paused' : undefined"
      >
        <h4 class="text-label font-label text-primary">
          {{ localize(copy.releases, props.locale) }}
        </h4>
        <UiButton size="sm" variant="secondary" :aria-pressed="paused" @click="paused = !paused">
          {{ localize(copy.sampling, props.locale) }}
        </UiButton>
      </UiSurface>
      <UiCard class="min-w-0" data-contract-material="records">
        <UiTable glass-nesting="inherit" :aria-label="localize(copy.releases, props.locale)">
          <thead>
            <tr>
              <th scope="col">{{ localize(copy.runtime, props.locale) }}</th>
              <th scope="col">{{ localize(copy.details, props.locale) }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="runtime in runtimes" :key="runtime" :aria-selected="selected === runtime">
              <td>{{ runtime }}</td>
              <td>
                <UiButton
                  size="sm"
                  variant="ghost"
                  :aria-label="`${localize(copy.details, props.locale)} ${runtime}`"
                  :aria-pressed="selected === runtime"
                  @click="selected = runtime"
                >
                  {{ localize(copy.details, props.locale) }}
                </UiButton>
              </td>
            </tr>
          </tbody>
        </UiTable>
      </UiCard>
      <div class="flex flex-wrap gap-3" data-neoverse-material="solid">
        <UiCard data-contract-material="solid">Solid</UiCard>
        <UiCard data-neoverse-material="glass" data-contract-material="nested-glass"
          >Aurora Glass</UiCard
        >
        <UiCard surface="glass-immersive" data-contract-material="explicit-glass"
          >glass-immersive</UiCard
        >
        <UiCard surface="none" data-contract-material="none">none</UiCard>
      </div>
    </div>
  </section>
</template>
