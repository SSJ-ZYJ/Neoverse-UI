<script setup lang="ts">
import { onMounted, ref, shallowRef, watch } from 'vue';
import { localize } from '../../content/playground-content';
import type { LabModuleProps } from '../../features/catalogue/types';
import { resolvedTheme } from '../../runtime/theme-state';
import { primitiveColorGroups } from './primitive-colors-data';
import { formatResolvedColor } from './resolved-color';

const props = defineProps<LabModuleProps>();
const gallery = ref<HTMLElement | null>(null);
const resolvedColors = shallowRef(new Map<string, string>());

function updateResolvedColors() {
  const root = gallery.value;
  const view = root?.ownerDocument.defaultView;
  if (!root || !view) return;
  const colors = new Map<string, string>();
  for (const swatch of root.querySelectorAll('[data-primitive-color]')) {
    const variable = swatch.getAttribute('data-primitive-color');
    if (variable)
      colors.set(variable, formatResolvedColor(view.getComputedStyle(swatch).backgroundColor));
  }
  resolvedColors.value = colors;
}

onMounted(updateResolvedColors);
watch(resolvedTheme, updateResolvedColors, { flush: 'post' });
</script>

<template>
  <div ref="gallery" class="color-gallery">
    <div class="color-gallery__scales">
      <article v-for="group in primitiveColorGroups" :key="group.pattern">
        <header class="color-gallery__scale-heading">
          <h3 class="text-label font-label text-primary">
            {{ localize(group.label, props.locale) }}
          </h3>
          <code class="text-code text-muted">{{ group.pattern }}</code>
        </header>
        <ol
          class="color-gallery__scale"
          :data-utility="group.pattern === '--neoverse-color-*' || undefined"
          data-color-scale
        >
          <li
            v-for="token in group.items"
            :key="token.variable"
            class="color-gallery__shade"
            :data-ink="token.ink"
            :data-transparent="token.step === 'transparent' || undefined"
            data-color-swatch-cell
            :title="`${token.variable}: ${resolvedColors.get(token.variable) ?? ''}`"
          >
            <span
              class="color-gallery__fill"
              :data-primitive-color="token.variable"
              :style="{ backgroundColor: `var(${token.variable})` }"
              aria-hidden="true"
            />
            <div class="color-gallery__meta">
              <code class="color-gallery__step">{{ token.step }}</code>
              <span class="color-gallery__hex">{{ resolvedColors.get(token.variable) }}</span>
            </div>
          </li>
        </ol>
      </article>
    </div>
  </div>
</template>

<style scoped>
.color-gallery {
  display: grid;
  gap: var(--neoverse-space-4);
  container-type: inline-size;
}

.color-gallery__scales {
  display: grid;
  gap: var(--neoverse-space-5);
}

.color-gallery__scales > article {
  content-visibility: auto;
  contain-intrinsic-size: auto 128px;
}

.color-gallery__scale-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--neoverse-space-1) var(--neoverse-space-3);
  margin-block-end: var(--neoverse-space-2);
}

.color-gallery__scale {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
  overflow: hidden;
  border: var(--neoverse-border-width-thin) solid var(--neoverse-color-border-default);
  border-radius: var(--neoverse-radius-card);
}

.color-gallery__shade {
  position: relative;
  display: grid;
  min-block-size: 4.5rem;
  align-content: end;
  padding: var(--neoverse-space-2);
  overflow: hidden;
}

.color-gallery__fill {
  position: absolute;
  inset: 0;
}

.color-gallery__shade[data-transparent] {
  background:
    repeating-conic-gradient(
      var(--neoverse-color-surface-subtle) 0% 25%,
      var(--neoverse-color-border-default) 0% 50%
    )
    0 0 / var(--neoverse-space-3) var(--neoverse-space-3);
}

.color-gallery__meta {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 0.125rem;
  min-inline-size: 0;
}

.color-gallery__shade[data-ink='dark'] .color-gallery__meta {
  color: var(--neoverse-color-neutral-900);
}

.color-gallery__shade[data-ink='light'] .color-gallery__meta {
  color: var(--neoverse-color-white);
}

.color-gallery__shade[data-ink='auto'] .color-gallery__meta {
  justify-self: start;
  padding: 0.125rem var(--neoverse-space-2);
  border-radius: var(--neoverse-radius-xs);
  background: color-mix(in srgb, var(--neoverse-color-surface-canvas) 82%, transparent);
  color: var(--neoverse-color-text-primary);
}

.color-gallery__step {
  font-family: var(--neoverse-typography-code-font-family);
  font-size: var(--neoverse-font-size-xs);
  font-weight: var(--neoverse-font-weight-semibold);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.color-gallery__hex {
  font-family: var(--neoverse-typography-code-font-family);
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  opacity: 0.82;
  overflow-wrap: anywhere;
}

@container (min-width: 24rem) {
  .color-gallery__scale {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
}

@container (min-width: 44rem) {
  .color-gallery__scale {
    grid-template-columns: repeat(11, minmax(0, 1fr));
  }
}

.color-gallery__scale[data-utility] {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
</style>
