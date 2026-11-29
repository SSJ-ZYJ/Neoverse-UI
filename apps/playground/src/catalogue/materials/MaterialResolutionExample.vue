<script setup lang="ts">
import { UiButton, UiCard, UiControlSurface, UiSurface } from '@neoverse-ui/vue';
import { localize, localized } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';

const props = defineProps<LabModuleProps>();
const copy = {
  title: localized('Material resolution', '材质解析'),
  panel: localized('Panel', '表面'),
  controls: localized('Grouped controls', '成组控件'),
  button: localized('Continue', '继续'),
  borrowed: localized('Borrow Glass ancestry', '借用上层极光玻璃'),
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
