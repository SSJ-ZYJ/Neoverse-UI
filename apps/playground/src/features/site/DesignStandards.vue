<script setup lang="ts">
import { UiAction } from '@neoverse-ui/vue';
import { computed } from 'vue';
import type { Locale } from '../../content/playground-content';
import { specimenById } from '../catalogue/lab-modules';
import type { Adapter } from '../usage/example-route';
import { standardUsage } from '../usage/standards';
import LabIcon from '../workspace/LabIcon.vue';
import { type StandardId, standards, standardsTitle } from './design-standards';
import ExampleTabs from './ExampleTabs.vue';
import { referenceHref } from './navigation';
import StandardExample from './StandardExample.vue';

const props = defineProps<{ locale: Locale; topic: StandardId; playground: string }>();
const guide = computed(() => standards[props.topic]);
const example = computed(() => standardUsage(props.locale)[props.topic]);
const reference = computed(() => specimenById(guide.value.specimen));
const adapter = defineModel<Adapter>('adapter', { required: true });
</script>

<template>
  <article class="library-page design-standards">
    <header class="library-detail">
      <span class="text-secondary">{{ standardsTitle[locale] }}</span>
      <h1>{{ guide.label[locale] }}</h1>
    </header>
    <div class="design-standards__spread">
      <div class="design-standards__copy">
        <h2>{{ guide.title[locale] }}</h2>
        <ul>
          <li v-for="rule in guide.rules" :key="rule.en">{{ rule[locale] }}</li>
        </ul>
        <div class="design-standards__links">
          <UiAction
            v-if="reference"
            :href="referenceHref(guide.specimen, true)"
            size="sm"
            variant="secondary"
            >{{ reference.label[locale]
            }}<template #trailing><LabIcon name="arrow-right" /></template></UiAction
          >
        </div>
      </div>
      <ExampleTabs
        v-model:adapter="adapter"
        :locale="locale"
        :example="example"
        :playground="playground"
      >
        <StandardExample :topic="topic" :locale="locale" :adapter="adapter" />
      </ExampleTabs>
    </div>
  </article>
</template>
