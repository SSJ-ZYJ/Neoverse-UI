<script setup lang="ts">
import api from 'virtual:component-api';
import { UiTable } from '@neoverse-ui/vue';
import { computed } from 'vue';
import { apiDescription } from '../../content/api-descriptions';
import { eventDescription } from '../../content/api-events';
import { slotDescription } from '../../content/api-slots';
import { type Locale, localized } from '../../content/playground-content';

const props = defineProps<{ locale: Locale; names: readonly string[] }>();
const components = computed(() => props.names.map((name) => ({ name, reference: api[name] })));
const property = localized('Prop', '属性');
const explanation = localized('Description', '说明');
const type = localized('Type / options', '类型 / 可选值');
const initial = localized('Default', '默认值');
const required = localized('Required', '必填');
const events = localized('Vue events', 'Vue 事件');
const callbacks = localized('React callbacks', 'React 回调');
const slots = localized('Vue slots → React props', 'Vue 插槽 → React 属性');
const note = localized(
  'Types and defaults follow the Vue declaration. Different React names are shown alongside.',
  '类型和默认值取自 Vue 声明。React 属性名不同时，会并列标出。',
);
</script>

<template>
  <section class="library-reference" aria-labelledby="component-api">
    <header>
      <h2 id="component-api">API</h2>
      <p class="text-secondary text-body-sm">{{ note[locale] }}</p>
    </header>
    <template v-for="{ name, reference } in components" :key="name">
      <section v-if="reference" class="library-reference__component" :data-specimen-api="name">
        <h3 v-if="names.length > 1"><code>{{ name }}</code></h3>
        <UiTable :aria-label="`${name} API`" :striped="false" stacked>
          <thead>
            <tr>
              <th scope="col">{{ property[locale] }}</th>
              <th scope="col">{{ explanation[locale] }}</th>
              <th scope="col">{{ type[locale] }}</th>
              <th scope="col">{{ initial[locale] }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in reference.rows" :key="row.name">
              <th scope="row">
                <span v-if="row.react" class="library-reference__binding">Vue </span>
                <code>{{ row.name }}</code>
                <template v-if="row.react">
                  <br /><span class="library-reference__binding">React </span>
                  <code>{{ row.react }}</code>
                </template>
              </th>
              <td class="library-reference__description" :data-label="explanation[locale]">
                {{ apiDescription(name, row.name, locale) }}
              </td>
              <td :data-label="type[locale]"><code>{{ row.type }}</code></td>
              <td :data-label="initial[locale]">
                <span v-if="row.required">{{ required[locale] }}</span>
                <code v-else-if="row.value !== undefined">{{ row.value }}</code>
                <span v-else class="text-secondary">—</span>
              </td>
            </tr>
          </tbody>
        </UiTable>
        <template
          v-for="group in [
            { title: events, names: reference.events },
            { title: callbacks, names: reference.callbacks },
          ]"
          :key="group.title.en"
        >
          <div v-if="group.names.length">
            <component :is="names.length > 1 ? 'h4' : 'h3'">{{ group.title[locale] }}</component>
            <dl>
              <template v-for="event in group.names" :key="event">
                <dt><code>{{ event }}</code></dt>
                <dd>{{ eventDescription(name, event, locale) }}</dd>
              </template>
            </dl>
          </div>
        </template>
        <div v-if="reference.content.length">
          <component :is="names.length > 1 ? 'h4' : 'h3'">{{ slots[locale] }}</component>
          <dl>
            <template v-for="{ slot, prop } in reference.content" :key="slot">
              <dt>
                <code>#{{ slot }}<template v-if="prop"> → {{ prop }}</template></code>
                <span v-if="!prop"> (Vue)</span>
              </dt>
              <dd>{{ slotDescription(name, slot, locale) }}</dd>
            </template>
          </dl>
        </div>
      </section>
    </template>
  </section>
</template>
