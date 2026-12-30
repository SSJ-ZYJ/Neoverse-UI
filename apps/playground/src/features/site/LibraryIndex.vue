<script setup lang="ts">
import { UiSearchBox } from '@neoverse-ui/vue';
import type { Locale } from '../../content/playground-content';
import { createCatalogue } from './catalogue';
import type { SiteSection } from './navigation';

const props = defineProps<{ locale: Locale; section: SiteSection }>();
const { query, results, search, clear, empty } = createCatalogue(props.section.id);
</script>

<template>
  <div class="library-page">
    <header class="library-index__heading">
      <div>
        <h1>{{ section.label[locale] }}</h1>
        <p class="text-secondary">{{ section.intro[locale] }}</p>
      </div>
      <UiSearchBox
        v-model="query"
        :aria-label="search[locale]"
        :placeholder="search[locale]"
        :clear-label="clear[locale]"
      />
    </header>
    <p v-if="!results.length" role="status">{{ empty[locale] }}</p>
    <section v-for="{ family, pages } in results" :key="family.id" class="library-group">
      <h2>{{ family.label[locale] }}</h2>
      <ul>
        <li v-for="page in pages" :key="page.id">
          <a :href="`#/view/${page.id}`" class="ui-hover-wash">
            {{ page.label[locale] }}
            <small v-if="page.apiNames.length && section.id === 'components'">{{
              page.apiNames.join(' · ')
            }}</small>
          </a>
        </li>
      </ul>
    </section>
  </div>
</template>
