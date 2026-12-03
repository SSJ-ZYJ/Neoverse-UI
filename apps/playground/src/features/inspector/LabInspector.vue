<script setup lang="ts">
import { attachLayoutSizeMotion } from '@neoverse-ui/motion';
import { defaultMaterial, type Material } from '@neoverse-ui/tokens';
import {
  type FormControlValue,
  UiAction,
  UiButton,
  UiIconButton,
  UiSelect,
} from '@neoverse-ui/vue';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { componentContracts } from '../../catalogue/compositions/contract-lab';
import { appCopy, type Locale, localize, localized } from '../../content/playground-content';
import { readMaterialFromSearch } from '../../runtime/material-runtime';
import { materialScopeOptions } from '../../runtime/preference-segments';
import { vScrollEdges } from '../../runtime/scroll-edges';
import { resolvedTheme } from '../../runtime/theme-state';
import type { LabFamilyEntry, LabSpecimen } from '../catalogue/lab-modules';
import type { SpecimenField, SpecimenSession } from '../specimens/lab-specimen-config';
import LabIcon from '../workspace/LabIcon.vue';
import LabInspectorField from './LabInspectorField.vue';

const props = defineProps<{
  locale: Locale;
  material: Material;
  persistent: boolean;
  family: LabFamilyEntry | undefined;
  specimen: LabSpecimen | undefined;
  session: SpecimenSession | undefined;
}>();
const emit = defineEmits<{ close: []; editPreview: [update: () => void, fade: boolean] }>();
const copy = {
  information: localized('Information', '信息'),
  overview: localized(
    'Select a component page in the Explorer to inspect its details.',
    '在资源浏览中选择组件页面，即可查看详细信息。',
  ),
  family: localized('Family', '分类'),
  selectionId: localized('Selection ID', '所选项目 ID'),
  apis: localized('Component APIs', '组件 API'),
  packages: localized('Packages', '所属包'),
  frame: localized('Open isolated preview', '打开独立预览'),
  properties: localized('Properties', '属性'),
  materialScope: localized('Material scope', '局部材质作用域'),
  modified: localized('Modified', '已修改'),
  fixedSpecimen: localized(
    'This page is read-only. Use the stage to interact with it.',
    '此页面为只读。可在舞台中体验实际交互。',
  ),
  editable: localized(
    'Only the listed fields can be edited. Other parameters stay as provided by the page or component.',
    '仅可编辑下列字段。其余参数由页面或组件决定。',
  ),
  reset: localized('Reset specimen', '重置示例'),
  states: localized('Variants and states', '变体与状态'),
  statesDescription: localized(
    'Open the isolated preview to compare the available states.',
    '打开独立预览以对比可用状态。',
  ),
} as const;
const groupLabels = {
  layout: localized('Layout', '布局'),
  appearance: localized('Appearance', '外观'),
  content: localized('Content', '内容'),
  interaction: localized('Interaction', '交互'),
};
const scopeChoices = computed(() =>
  materialScopeOptions.map(({ value, label }) => ({
    value,
    label: localize(label, props.locale),
  })),
);
const fieldGroups = computed(() => {
  const groups = new Map<SpecimenField['group'], SpecimenField[]>();
  for (const field of props.session?.fields ?? []) {
    if (!field.visible) continue;
    const fields = groups.get(field.group);
    if (fields) fields.push(field);
    else groups.set(field.group, [field]);
  }
  return [...groups];
});
const selection = computed(() => props.specimen);
const packages = computed(() => {
  const ownership = new Set<string>();
  for (const name of props.specimen?.apiNames ?? []) {
    const contract = componentContracts.find((entry) => entry.name === name);
    if (contract === undefined) continue;
    if (contract.vue !== 'none') ownership.add('@neoverse-ui/vue');
    if (contract.react !== 'none') ownership.add('@neoverse-ui/react');
  }
  return [...ownership];
});
const frameHref = computed(() => {
  if (selection.value === undefined) return undefined;
  const query = new URLSearchParams({ theme: resolvedTheme.value, lang: props.locale });
  const localScope =
    props.session?.supportsMaterialScope && props.session.materialScope !== 'inherit'
      ? props.session.materialScope
      : undefined;
  const explicitQuery =
    typeof window !== 'undefined' ? readMaterialFromSearch(window.location.search) : undefined;
  const frameMaterial =
    localScope ??
    (props.material !== defaultMaterial || explicitQuery ? props.material : undefined);
  if (frameMaterial !== undefined) query.set('material', frameMaterial);
  return `/frame?${query}#${selection.value.id}`;
});

const visualChoices = new Set([
  'appearance',
  'corner',
  'density',
  'measure',
  'orientation',
  'placeholder',
  'surface',
  'tone',
  'variant',
]);

function usesPreviewFade(field: SpecimenField): boolean {
  return (
    field.source === 'props' &&
    (field.kind === 'select' || field.kind === 'boolean') &&
    (field.group === 'appearance' || field.group === 'layout' || visualChoices.has(field.key))
  );
}

function editField(field: SpecimenField, value: unknown): void {
  const session = props.session;
  if (!session || Object.is(value, field.value)) return;
  emit('editPreview', () => session.edit(field.source, field.key, value), usesPreviewFade(field));
}

function resetSpecimen(): void {
  const session = props.session;
  if (!session) return;
  const fade = session.fields.some((field) => field.edited && usesPreviewFade(field));
  emit('editPreview', () => session.reset(), fade);
}

function selectMaterialScope(value: FormControlValue): void {
  const session = props.session;
  if (session) emit('editPreview', () => session.setMaterialScope(value), false);
}

const inspectorBodyRef = ref<HTMLElement | null>(null);
let detachInspectorMotion: (() => void) | undefined;

onMounted(() => {
  if (inspectorBodyRef.value !== null) {
    // The body owns one size-motion group: sections and compact controls opt in
    // with the shared `data-neoverse-size-motion` markers, so language and
    // property changes ride the same `spatial` role as the rest of the shell.
    detachInspectorMotion = attachLayoutSizeMotion(inspectorBodyRef.value);
  }
});

onBeforeUnmount(() => {
  detachInspectorMotion?.();
});
</script>

<template>
  <header class="playground-shell__panel-header ui-scroll-top__header">
    <div class="playground-shell__panel-title">
      <h2 id="inspector-title" class="text-title-sm font-title text-primary">
        {{ localize(appCopy.inspector.label, locale) }}
      </h2>
      <UiIconButton
        v-if="!persistent"
        variant="ghost"
        surface="none"
        size="sm"
        :label="localize(appCopy.inspector.close, locale)"
        @click="emit('close')"
      >
        <LabIcon name="close" />
      </UiIconButton>
    </div>
  </header>
  <div
    ref="inspectorBodyRef"
    v-scroll-edges
    class="playground-shell__panel-body playground-inspector scrollbar-immersive ui-scroll-top__viewport"
  >
    <section
      aria-labelledby="inspector-information"
      data-neoverse-layout-handoff="inspector-info"
      data-neoverse-layout-handoff-resize
      data-neoverse-size-motion
    >
      <h3 id="inspector-information" class="playground-inspector__label">
        {{ localize(copy.information, locale) }}
      </h3>
      <template v-if="selection">
        <p class="text-title-sm font-title text-primary">
          {{ localize(selection.label, locale) }}
        </p>
        <dl class="playground-inspector__details text-body-sm">
          <template v-if="family">
            <dt>{{ localize(copy.family, locale) }}</dt>
            <dd>{{ localize(family.label, locale) }}</dd>
          </template>
          <dt>{{ localize(copy.selectionId, locale) }}</dt>
          <dd><code>{{ selection.id }}</code></dd>
          <template v-if="selection.apiNames.length > 0">
            <dt>{{ localize(copy.apis, locale) }}</dt>
            <dd class="flex flex-wrap gap-x-2 gap-y-1">
              <code v-for="name in selection.apiNames" :key="name">{{ name }}</code>
            </dd>
          </template>
          <template v-if="packages.length > 0">
            <dt>{{ localize(copy.packages, locale) }}</dt>
            <dd class="flex flex-wrap gap-x-2 gap-y-1">
              <code v-for="name in packages" :key="name">{{ name }}</code>
            </dd>
          </template>
        </dl>
        <UiAction
          v-if="frameHref"
          :href="frameHref"
          tabindex="0"
          size="sm"
          variant="ghost"
          surface="none"
          class="playground-inspector__frame-link"
          data-neoverse-size-motion
        >
          <span class="truncate" data-neoverse-size-motion-label>{{
            localize(copy.frame, locale)
          }}</span>
          <template #trailing><LabIcon name="arrow-right" /></template>
        </UiAction>
      </template>
      <p v-else class="text-body-sm text-secondary">{{ localize(copy.overview, locale) }}</p>
    </section>
    <section
      aria-labelledby="inspector-properties"
      data-neoverse-layout-handoff="inspector-props"
      data-neoverse-size-motion
    >
      <h3 id="inspector-properties" class="playground-inspector__label">
        {{ localize(copy.properties, locale) }}
      </h3>
      <template v-if="session">
        <p class="text-body-sm text-secondary">{{ localize(copy.editable, locale) }}</p>
        <p v-if="session.note" class="text-body-sm text-secondary">
          {{ localize(session.note, locale) }}
        </p>
        <div
          v-if="session.supportsMaterialScope"
          class="grid min-w-0 gap-1"
          data-specimen-control="materialScope"
          data-neoverse-size-motion
        >
          <label for="inspector-control-material-scope" class="text-body-sm text-primary">
            {{ localize(copy.materialScope, locale) }}
          </label>
          <UiSelect
            id="inspector-control-material-scope"
            :aria-label="localize(copy.materialScope, locale)"
            :model-value="session.materialScope"
            :options="scopeChoices"
            class="w-full min-w-0"
            @update:model-value="selectMaterialScope"
          />
          <p v-if="session.materialScope !== 'inherit'" class="text-caption text-secondary">
            {{ localize(copy.modified, locale) }}
          </p>
        </div>
        <div
          v-for="[ group, fields ] in fieldGroups"
          :key="group ?? 'ungrouped'"
          class="grid min-w-0 gap-3"
          :role="group ? 'group' : undefined"
          :aria-labelledby="group ? `inspector-group-${group}` : undefined"
        >
          <h4 v-if="group" :id="`inspector-group-${group}`" class="playground-inspector__label">
            {{ localize(groupLabels[group], locale) }}
          </h4>
          <LabInspectorField
            v-for="field in fields"
            :key="`${specimen?.id}-${field.source}-${field.key}`"
            :field="field"
            :locale="locale"
            @edit="editField(field, $event)"
          />
        </div>
        <UiButton variant="secondary" size="sm" class="justify-self-start" @click="resetSpecimen">
          {{ localize(copy.reset, locale) }}
        </UiButton>
      </template>
      <p v-else class="text-body-sm text-secondary">
        {{ localize(specimen ? copy.fixedSpecimen : copy.overview, locale) }}
      </p>
    </section>
    <section v-if="!session && selection" aria-labelledby="inspector-states">
      <h3 id="inspector-states" class="playground-inspector__label">
        {{ localize(copy.states, locale) }}
      </h3>
      <p class="text-body-sm text-secondary">{{ localize(copy.statesDescription, locale) }}</p>
    </section>
  </div>
</template>
