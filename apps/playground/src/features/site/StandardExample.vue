<script setup lang="ts">
import { ref } from 'vue';
import type { adapterPackageNames, Locale } from '../../content/playground-content';
import RecipePreview from '../usage/RecipePreview.vue';
import { type StandardId, standards } from './design-standards';

defineProps<{ locale: Locale; topic: StandardId; adapter: keyof typeof adapterPackageNames }>();
const surface = ref<string>();
</script>

<template>
  <figure class="standard-example" :data-specimen-standard="topic">
    <div
      class="standard-example__stage"
      :class="{ 'standard-example__stage--optical': topic === 'materials' }"
    >
      <RecipePreview
        v-if="topic === 'materials'"
        :id="topic"
        v-model="surface"
        :locale="locale"
        :adapter="adapter"
      />
      <RecipePreview v-else :id="topic" :locale="locale" :adapter="adapter" />
    </div>
    <figcaption>{{ standards[topic].exercise[locale] }}</figcaption>
  </figure>
</template>
