<script setup lang="ts">
import { localize, moduleCopy } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import { typographyTokens } from './lab-data';

const props = defineProps<LabModuleProps>();
const { groups } = moduleCopy.typography.scale;
const textRoles = [
  { className: 'text-primary', label: moduleCopy.typography.scale.roles.primary },
  { className: 'text-secondary', label: moduleCopy.typography.scale.roles.secondary },
  { className: 'text-muted', label: moduleCopy.typography.scale.roles.muted },
] as const;
const roleGroups = Object.entries(groups).map(([role, label]) => ({
  role,
  label,
  tokens: typographyTokens.filter(({ className }) =>
    role === 'supporting'
      ? /^(text-caption|text-code) /.test(className)
      : className.startsWith(`text-${role}-`),
  ),
}));

function sampleFor(className: string): string {
  if (className.startsWith('text-code ')) {
    return localize(moduleCopy.typography.codeSample, props.locale);
  }
  if (className.startsWith('text-body-') || className.startsWith('text-caption ')) {
    return localize(moduleCopy.typography.bodySample, props.locale);
  }
  return localize(moduleCopy.typography.sample, props.locale);
}
</script>

<template>
  <div class="typography-scale mx-auto grid w-full min-w-0 max-w-reading gap-6">
    <section v-for="group in roleGroups" :key="group.role" class="min-w-0">
      <h3 class="border-b border-subtle pb-2 font-title text-title-md text-primary">
        {{ localize(group.label, props.locale) }}
      </h3>
      <dl class="divide-y divide-subtle">
        <div
          v-for="token in group.tokens"
          :key="token.className"
          class="typography-scale__row py-3"
        >
          <dt class="text-body-sm text-secondary">{{ localize(token.label, props.locale) }}</dt>
          <dd
            :class="token.className"
            class="min-w-0 text-primary"
            :data-type-scale="token.label.en"
          >
            {{ sampleFor(token.className) }}
          </dd>
        </div>
      </dl>
    </section>

    <section class="min-w-0">
      <h3 class="border-b border-subtle pb-2 font-title text-title-md text-primary">
        {{ localize(moduleCopy.typography.scale.roles.label, props.locale) }}
      </h3>
      <dl class="divide-y divide-subtle">
        <div v-for="role in textRoles" :key="role.className" class="typography-scale__row py-3">
          <dt class="text-body-sm text-secondary">{{ localize(role.label, props.locale) }}</dt>
          <dd class="min-w-0 text-body-md" :class="role.className">
            {{ localize(moduleCopy.typography.bodySample, props.locale) }}
          </dd>
        </div>
      </dl>
    </section>

    <details class="nv-disclosure border-t border-subtle pt-3">
      <summary class="cursor-pointer text-label-md text-primary">
        {{ localize(moduleCopy.typography.scale.reference, props.locale) }}
      </summary>
      <dl class="mt-3 divide-y divide-subtle">
        <div v-for="token in typographyTokens" :key="token.className" class="grid gap-1 py-2">
          <dt class="text-body-sm text-secondary">{{ localize(token.label, props.locale) }}</dt>
          <dd class="min-w-0 [overflow-wrap:anywhere]">
            <code class="block font-code text-caption text-primary">{{ token.className }}</code>
            <code class="block font-code text-caption text-secondary">{{
              token.variables.join(' · ')
            }}</code>
          </dd>
        </div>
      </dl>
    </details>
  </div>
</template>

<style scoped>
.typography-scale {
  container-type: inline-size;
}

.typography-scale__row {
  display: grid;
  gap: var(--neoverse-space-1);
  overflow-wrap: anywhere;
}

@container (min-width: 32rem) {
  .typography-scale__row {
    grid-template-columns: 11rem minmax(0, 1fr);
    align-items: baseline;
    column-gap: var(--neoverse-space-4);
  }
}
</style>
