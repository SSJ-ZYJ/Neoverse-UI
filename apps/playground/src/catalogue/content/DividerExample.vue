<script setup lang="ts">
import { type DividerProps, type DividerVariant, UiDivider } from '@neoverse-ui/vue';
import {
  type Locale,
  type LocalizedText,
  localize,
  localized,
} from '../../content/playground-content';

const props = defineProps<{
  locale: Locale;
  configuration: Pick<DividerProps, 'orientation' | 'variant' | 'align'>;
  variants: readonly { value: DividerVariant; label: LocalizedText }[];
}>();

const copy = {
  label: localized('Labeled divider', '带文字标签分隔线'),
  text: localized('Section break', '章节分隔'),
  before: localized('Before', '之前'),
  after: localized('After', '之后'),
} as const;
</script>

<template>
  <div class="mx-auto grid w-full max-w-container-sm min-w-0 gap-5" data-content-divider>
    <div class="divider-row">
      <div class="divider-row__meta">
        <span class="text-label font-label text-primary">
          {{ localize(copy.label, props.locale) }}
        </span>
        <code class="text-caption text-muted">UiDivider</code>
      </div>
      <div
        :class="props.configuration.orientation === 'vertical' && 'flex items-center'"
        data-specimen-variant-target
      >
        <p class="m-0 text-body-sm text-secondary">{{ localize(copy.before, props.locale) }}</p>
        <UiDivider
          v-bind="props.configuration"
          :label="localize(copy.text, props.locale)"
          data-specimen-divider
        />
        <p class="m-0 text-body-sm text-secondary">{{ localize(copy.after, props.locale) }}</p>
      </div>
    </div>

    <div class="neoverse-prose grid min-w-0 gap-5">
      <div v-for="variant in props.variants" :key="variant.value" class="divider-row">
        <div class="divider-row__meta">
          <span class="text-label font-label text-primary">
            {{ localize(variant.label, props.locale) }}
          </span>
          <code class="text-caption text-muted">{{
            variant.value === 'solid' ? '<hr>' : `<hr data-divider="${variant.value}">`
          }}</code>
        </div>
        <div class="divider-row__comparison">
          <hr
            :data-divider="variant.value === 'solid' ? undefined : variant.value"
            class="divider-row__rule"
          >
          <UiDivider
            :variant="variant.value"
            :label="localize(copy.text, props.locale)"
            class="divider-row__rule"
            :data-divider-labeled="variant.value"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.divider-row {
  display: grid;
  gap: var(--neoverse-space-2);
  padding-block: var(--neoverse-space-2);
}

.divider-row__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--neoverse-space-2);
}

.divider-row__comparison {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: var(--neoverse-space-4);
}

.divider-row__rule {
  margin-block: var(--neoverse-space-3);
}
</style>
