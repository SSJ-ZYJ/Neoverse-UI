<script setup lang="ts">
import type { Material } from '@neoverse-ui/tokens';
import type { BadgeVariant, SegmentOption } from '@neoverse-ui/vue';
import {
  UiBadge,
  UiButton,
  UiCard,
  UiGrid,
  UiSegmentedControl,
  UiStack,
  UiSurface,
} from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import { localize, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import { comparisonMaterials, materialNames } from '../../runtime/preference-segments';

const props = defineProps<LabModuleProps>();
const copy = moduleCopy.composition.previewModes.accessibility;
const mode = ref('summary');

const options = computed<readonly SegmentOption[]>(() => [
  { value: 'summary', label: localize(copy.summary, props.locale) },
  { value: 'details', label: localize(copy.details, props.locale) },
]);

const badgeTone: Record<Material, BadgeVariant> = {
  solid: 'success',
  frosted: 'info',
  glass: 'warning',
};
</script>

<template>
  <UiStack
    :gap="4"
    class="playground-reduced-transparency-preview"
    data-composition-mode="accessibility"
  >
    <UiGrid :columns="{ base: 1, md: 3 }" :gap="4">
      <div
        v-for="material in comparisonMaterials"
        :key="material"
        :data-neoverse-material="material"
        class="grid"
      >
        <UiCard :data-accessibility-surface="material" class="h-full">
          <UiStack :gap="3" class="h-full">
            <UiStack :gap="2">
              <div class="flex items-start justify-between gap-2">
                <p class="text-label-lg font-label text-primary">
                  {{ localize(materialNames[material], props.locale) }}
                </p>
                <UiBadge :variant="badgeTone[material]" class="shrink-0">
                  {{ localize(copy.fallbackBadge, props.locale) }}
                </UiBadge>
              </div>
              <p class="text-body-sm text-secondary">
                {{ localize(copy.cardBody, props.locale) }}
              </p>
            </UiStack>
            <UiStack
              direction="row"
              :gap="2"
              class="mt-auto flex-wrap items-center justify-between"
            >
              <span class="text-caption text-muted">{{ material }}</span>
              <UiButton :variant="material === 'frosted' ? 'primary' : 'secondary'" size="sm">
                {{ localize(material === 'frosted' ? copy.apply : copy.continue, props.locale) }}
              </UiButton>
            </UiStack>
          </UiStack>
        </UiCard>
      </div>
    </UiGrid>

    <div data-neoverse-material="glass">
      <UiSurface
        surface="glass-immersive"
        class="p-4"
        data-accessibility-surface="glass-immersive"
        role="toolbar"
        :aria-label="localize(copy.toolbarTitle, props.locale)"
      >
        <UiStack :gap="3">
          <UiStack :gap="1">
            <p class="text-label-lg font-label text-primary">
              {{ localize(copy.toolbarTitle, props.locale) }}
            </p>
            <p class="text-body-sm text-secondary">
              {{ localize(copy.toolbarBody, props.locale) }}
            </p>
          </UiStack>
          <UiStack direction="row" :gap="2" class="flex-wrap items-center">
            <UiSegmentedControl
              v-model="mode"
              surface="glass-subtle"
              :aria-label="localize(copy.toolbarTitle, props.locale)"
              :options="options"
            />
            <UiButton size="sm">{{ localize(copy.apply, props.locale) }}</UiButton>
          </UiStack>
        </UiStack>
      </UiSurface>
    </div>
  </UiStack>
</template>
