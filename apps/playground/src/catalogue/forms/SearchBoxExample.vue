<script setup lang="ts">
import { attachLayoutReflow } from '@neoverse-ui/motion';
import {
  type SearchBoxProps,
  UiBadge,
  UiButton,
  UiCombobox,
  UiEmptyState,
  UiSearchBox,
} from '@neoverse-ui/vue';
import { computed, ref, watchPostEffect } from 'vue';
import { formatLocalized, type Locale, localize } from '../../content/locale';
import SearchBoxFilters from './SearchBoxFilters.vue';
import {
  findSearchProjects,
  initialSearch,
  type SearchMode,
  searchCatalogue,
  searchModes,
} from './search-box-example';

const props = defineProps<
  Pick<SearchBoxProps, 'disabled' | 'readonly' | 'validation' | 'radius'> & {
    locale: Locale;
    contractMode?: boolean;
  }
>();
const query = defineModel<string>('query', { default: initialSearch.query });
const team = defineModel<string | number>('team', { default: initialSearch.team });
const status = defineModel<string | number>('status', { default: initialSearch.status });
const mode = ref<SearchMode>('default');
const selectedProject = ref<string | number | null>(null);
const submitted = ref<string | null>(null);
const resultRegion = ref<HTMLElement>();
const resultList = ref<HTMLUListElement>();
const catalogue = computed(() => searchCatalogue[props.locale]);
const results = computed(() =>
  findSearchProjects(props.locale, query.value, team.value, status.value),
);
const state = computed(() => {
  if (props.disabled || mode.value === 'disabled') return 'disabled';
  if (props.readonly || mode.value === 'readonly') return 'readonly';
  return 'default';
});

watchPostEffect((onCleanup) => {
  if (!props.contractMode && resultRegion.value && resultList.value) {
    onCleanup(
      attachLayoutReflow(resultRegion.value, resultList.value, '[data-contract-searchbox-result]'),
    );
  }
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
  <div class="grid w-full min-w-0 max-w-container-sm gap-6">
    <search
      v-if="!contractMode"
      class="grid min-w-0 gap-2"
      :aria-label="localize(catalogue.labels.suggestions, locale)"
      data-specimen-search-suggestions
    >
      <h3 class="text-label-lg font-label text-primary">
        {{ localize(catalogue.labels.suggestions, locale) }}
      </h3>
      <UiCombobox
        v-model="selectedProject"
        :options="catalogue.suggestions"
        :aria-label="localize(catalogue.labels.suggestions, locale)"
        :placeholder="localize(catalogue.labels.suggestionPlaceholder, locale)"
        :empty-label="localize(catalogue.labels.empty, locale)"
        :toggle-label="localize(catalogue.labels.suggestionToggle, locale)"
        :disabled="state === 'disabled'"
        :readonly="state === 'readonly'"
        :validation="validation ?? 'none'"
      />
    </search>
    <search
      class="grid min-w-0 gap-2"
      :aria-label="
        localize(contractMode ? catalogue.labels.query : catalogue.labels.inline, locale)
      "
    >
      <h3 v-if="!contractMode" class="text-label-lg font-label text-primary">
        {{ localize(catalogue.labels.inline, locale) }}
      </h3>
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
        <div
          :class="contractMode ? 'min-w-0' : 'flex min-w-0 flex-wrap items-end gap-2'"
          data-contract-searchbox-controls
        >
          <UiSearchBox
            v-model="query"
            v-bind="radius ? { radius } : {}"
            :class="!contractMode && 'min-w-0 flex-[2_1_16rem]'"
            name="query"
            :aria-label="localize(catalogue.labels.query, locale)"
            :placeholder="localize(catalogue.labels.placeholder, locale)"
            :clear-label="localize(catalogue.labels.clear, locale)"
            :filter-label="localize(catalogue.labels.filters, locale)"
            :disabled="state === 'disabled'"
            :readonly="state === 'readonly'"
            :validation="validation ?? 'none'"
          >
            <template v-if="contractMode" #filters>
              <SearchBoxFilters v-model:team="team" v-model:status="status" :locale="locale" />
            </template>
          </UiSearchBox>
          <SearchBoxFilters
            v-if="!contractMode"
            v-model:team="team"
            v-model:status="status"
            :locale="locale"
            class="flex-[1_1_14rem]"
            show-labels
          />
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-caption text-secondary" role="status">
            {{ formatLocalized(catalogue.labels.resultCount, locale, { count: results.length }) }}
          </p>
          <UiButton type="reset" size="sm" variant="ghost" data-contract-searchbox-reset>
            {{ localize(catalogue.labels.reset, locale) }}
          </UiButton>
        </div>
        <div ref="resultRegion" class="min-w-0">
          <ul
            ref="resultList"
            class="divide-y divide-subtle"
            :aria-hidden="!results.length || undefined"
          >
            <li
              v-for="project in results"
              :key="project.id"
              class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 py-2"
              :class="!contractMode && 'nv-appear'"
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
            v-if="!results.length"
            :class="!contractMode && 'nv-appear'"
            variant="compact"
            :title="localize(catalogue.labels.empty, locale)"
            :description="localize(catalogue.labels.emptyDescription, locale)"
            data-contract-searchbox-empty
          />
        </div>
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
            <UiButton type="submit" size="sm">
              {{ localize(catalogue.labels.submit, locale) }}
            </UiButton>
          </div>
          <output v-if="submitted !== null" data-contract-searchbox-submitted>{{
            submitted
          }}</output>
        </template>
      </form>
    </search>
  </div>
</template>
