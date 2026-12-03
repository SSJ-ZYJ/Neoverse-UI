<script setup lang="ts">
import { UiSelect } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { type Locale, localize } from '../../content/locale';
import { searchCatalogue } from './search-box-example';

const props = defineProps<{ locale: Locale; showLabels?: boolean }>();
const team = defineModel<string | number>('team', { required: true });
const status = defineModel<string | number>('status', { required: true });
const catalogue = computed(() => searchCatalogue[props.locale]);
const labels = computed(() => catalogue.value.labels);
</script>

<template>
  <div class="grid min-w-0 grid-cols-2 gap-2">
    <div class="grid min-w-0 gap-1">
      <span v-if="showLabels" aria-hidden="true" class="text-caption text-secondary">
        {{ localize(labels.team, locale) }}
      </span>
      <UiSelect
        v-model="team"
        :options="catalogue.teams"
        :aria-label="localize(labels.team, locale)"
        data-contract-searchbox-filter="team"
      />
    </div>
    <div class="grid min-w-0 gap-1">
      <span v-if="showLabels" aria-hidden="true" class="text-caption text-secondary">
        {{ localize(labels.status, locale) }}
      </span>
      <UiSelect
        v-model="status"
        :options="catalogue.statuses"
        :aria-label="localize(labels.status, locale)"
        data-contract-searchbox-filter="status"
      />
    </div>
  </div>
</template>
