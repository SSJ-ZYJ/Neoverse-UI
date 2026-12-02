<script setup lang="ts">
import {
  type SearchBoxProps,
  UiBadge,
  UiButton,
  UiEmptyState,
  UiSearchBox,
  UiSelect,
} from '@neoverse-ui/vue';
import { computed, ref } from 'vue';
import { formatLocalized, type Locale, localize } from '../../content/locale';
import {
  findSearchProjects,
  initialSearch,
  type SearchMode,
  searchCatalogue,
  searchModes,
} from './search-box-example';

const props = defineProps<
  Pick<SearchBoxProps, 'disabled' | 'readonly' | 'validation'> & {
    locale: Locale;
    contractMode?: boolean;
  }
>();
const query = defineModel<string>('query', { default: initialSearch.query });
const team = defineModel<string | number>('team', { default: initialSearch.team });
const status = defineModel<string | number>('status', { default: initialSearch.status });
const mode = ref<SearchMode>('default');
const submitted = ref<string | null>(null);
const catalogue = computed(() => searchCatalogue[props.locale]);
const results = computed(() =>
  findSearchProjects(props.locale, query.value, team.value, status.value),
);
const state = computed(() => {
  if (props.disabled || mode.value === 'disabled') return 'disabled';
  if (props.readonly || mode.value === 'readonly') return 'readonly';
  return 'default';
});

function reset() {
  query.value = initialSearch.query;
  team.value = initialSearch.team;
  status.value = initialSearch.status;
}

function submit(event: Event) {
  if (props.contractMode) {
    submitted.value = String(
      new FormData(event.currentTarget as HTMLFormElement).get('query') ?? '',
    );
  }
}
</script>

<template>
  <search :aria-label="localize(catalogue.labels.query, locale)" class="w-full max-w-container-sm">
    <form
      class="grid gap-3"
      data-contract-searchbox
      :data-contract-state="
        state === 'default' && validation && validation !== 'none' ? 'validation' : state
      "
      data-specimen-state-row
      @reset.prevent="reset"
      @submit.prevent="submit"
    >
      <div class="min-w-0" data-contract-searchbox-controls>
        <UiSearchBox
          v-model="query"
          name="query"
          :aria-label="localize(catalogue.labels.query, locale)"
          :placeholder="localize(catalogue.labels.placeholder, locale)"
          :clear-label="localize(catalogue.labels.clear, locale)"
          :filter-label="localize(catalogue.labels.filters, locale)"
          :disabled="state === 'disabled'"
          :readonly="state === 'readonly'"
          :validation="validation ?? 'none'"
        >
          <template #filters>
            <div class="grid grid-cols-2 gap-2">
              <div class="min-w-0">
                <UiSelect
                  v-model="team"
                  :options="catalogue.teams"
                  :aria-label="localize(catalogue.labels.team, locale)"
                  data-contract-searchbox-filter="team"
                />
              </div>
              <div class="min-w-0">
                <UiSelect
                  v-model="status"
                  :options="catalogue.statuses"
                  :aria-label="localize(catalogue.labels.status, locale)"
                  data-contract-searchbox-filter="status"
                />
              </div>
            </div>
          </template>
        </UiSearchBox>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-caption text-secondary" role="status">
          {{ formatLocalized(catalogue.labels.resultCount, locale, { count: results.length }) }}
        </p>
        <UiButton type="reset" size="sm" variant="ghost" data-contract-searchbox-reset>
          {{ localize(catalogue.labels.reset, locale) }}
        </UiButton>
      </div>
      <ul v-if="results.length" class="divide-y divide-subtle">
        <li
          v-for="project in results"
          :key="project.id"
          class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 py-2"
          :data-contract-searchbox-result="project.id"
        >
          <div class="grid min-w-0">
            <span class="text-label font-label text-primary">{{ project.name }}</span>
            <span class="text-caption text-secondary">{{ project.teamLabel }}</span>
          </div>
          <UiBadge :variant="project.status === 'active' ? 'success' : 'neutral'">
            {{ project.statusLabel }}
          </UiBadge>
        </li>
      </ul>
      <UiEmptyState
        v-else
        variant="compact"
        :title="localize(catalogue.labels.empty, locale)"
        :description="localize(catalogue.labels.emptyDescription, locale)"
        data-contract-searchbox-empty
      />
      <template v-if="contractMode">
        <div class="flex flex-wrap gap-2">
          <UiButton
            v-for="option in searchModes"
            :key="option.value"
            type="button"
            size="sm"
            variant="ghost"
            :aria-pressed="mode === option.value"
            :data-contract-searchbox-mode="option.value"
            @click="mode = option.value"
          >
            {{ localize(option.label, locale) }}
          </UiButton>
          <UiButton type="submit" size="sm">{{
            localize(catalogue.labels.submit, locale)
          }}</UiButton>
        </div>
        <output v-if="submitted !== null" data-contract-searchbox-submitted>{{ submitted }}</output>
      </template>
    </form>
  </search>
</template>
