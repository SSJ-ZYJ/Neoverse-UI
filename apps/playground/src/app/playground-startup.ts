import { layoutHandoffAttribute, layoutHandoffResizeAttribute } from '@neoverse-ui/motion';
import {
  defaultMaterial,
  getSurfaceClass,
  glassMaterial,
  layoutBreakpoints,
  type Material,
  materialCatalog,
  materials,
} from '@neoverse-ui/tokens';
import {
  catalogueSecondary,
  isLocale,
  type Locale,
  type LocalizedText,
  resolveWorkspaceLocale,
} from '../content/locale';
import { appCopy } from '../content/playground-content';
import { labDomains } from '../features/catalogue/lab-families';
import {
  defaultOverviewBackground,
  defaultStageBackground,
  stageBackgrounds,
} from '../features/stage/stage-background';
import {
  defaultShowcaseSurface,
  showcaseSurfaces,
  showcaseTiers,
} from '../features/workspace/showcase-surface';
import { selectInitialMaterialMode } from '../runtime/material-runtime';
import { playgroundPreferencesKey, readPreferences } from '../runtime/playground-preferences';
import type { ThemeMode } from '../runtime/playground-types';
import {
  defaultThemeMode,
  isReloadNavigation,
  selectInitialThemeMode,
  themeModes,
} from '../runtime/theme-runtime';
import { startupCatalogue } from './startup-canvas' with { type: 'macro' };
import { applyStartupLayout } from './startup-layout';

const desktopQuery = `(min-width: ${layoutBreakpoints.xl}px)`;
const materialRegistry = JSON.stringify(materials);
const panelSurface = getSurfaceClass('auto', 'panel');
const startupDrawerSurface = getSurfaceClass('auto', 'compactOverlay');
const surfaceAttributes =
  'data-surface="auto" data-neoverse-surface-hover="static" data-neoverse-surface-overflow="visible"';
const inspectorCopy = appCopy.inspector;

/** Put the mounted workspace's appearance rules on the document before CSS paints. */
export function renderWorkspaceStartupScript(
  theme: ThemeMode | undefined,
  locale: Locale | undefined,
  material: Material | undefined,
): string {
  // Serialize only self-contained helpers. Pass every argument that has a module-local default.
  return `<script>
  (() => {
    const preferences = (${readPreferences.toString()})(${JSON.stringify(playgroundPreferencesKey)});
    const root = document.documentElement;
    const query = new URLSearchParams(location.search);
    const queryTheme = query.get('theme');
    const theme = (${selectInitialThemeMode.toString()})(
      ${JSON.stringify(theme) ?? 'undefined'} ?? (${JSON.stringify(themeModes)}.includes(queryTheme) ? queryTheme : undefined), preferences.theme, (${isReloadNavigation.toString()})(),
      ${JSON.stringify(themeModes)}, ${JSON.stringify(defaultThemeMode)}
    );
    if (theme === 'system') root.removeAttribute('data-theme');
    else root.dataset.theme = theme;
    const queryMaterial = query.get('material');
    const material = (${selectInitialMaterialMode.toString()})(
      ${JSON.stringify(material) ?? 'undefined'} ?? (${materialRegistry}.includes(queryMaterial) ? queryMaterial : undefined), preferences.material, (${isReloadNavigation.toString()})(),
      ${JSON.stringify(defaultMaterial)}, (value) => ${materialRegistry}.includes(value)
    );
    root.dataset.neoverseMaterial = material;
    const locale = (${resolveWorkspaceLocale.toString()})(
      ${JSON.stringify(locale) ?? 'undefined'} ?? query.get('lang'), preferences.locale, navigator.language, (${isLocale.toString()})
    );
    root.lang = locale === 'zh' ? 'zh-CN' : 'en';
    if (root.dataset.playgroundView === 'site') return;
    root.toggleAttribute('data-startup-persistent', matchMedia(${JSON.stringify(desktopQuery)}).matches);
    if (${JSON.stringify(stageBackgrounds)}.includes(preferences.stageBackground)) {
      root.dataset.startupBackground = preferences.stageBackground;
    }
    root.dataset.startupSurface = material !== 'glass' ? material
      : ${JSON.stringify(showcaseSurfaces)}.includes(preferences.showcaseSurface)
        ? preferences.showcaseSurface
        : ${JSON.stringify(defaultShowcaseSurface)};
    if (query.get('fps') === '0') {
      root.dataset.startupFps = '0';
    }
  })();
</script>`;
}

/** Frame and fixture routes resolve the same material selection before first paint. */
export function renderMaterialStartupScript(material: Material | undefined): string {
  return `<script>
  (() => {
    const preferences = (${readPreferences.toString()})(${JSON.stringify(playgroundPreferencesKey)});
    const queryMaterial = new URLSearchParams(location.search).get('material');
    const material = (${selectInitialMaterialMode.toString()})(
      ${JSON.stringify(material) ?? 'undefined'} ?? (${materialRegistry}.includes(queryMaterial) ? queryMaterial : undefined), preferences.material, (${isReloadNavigation.toString()})(),
      ${JSON.stringify(defaultMaterial)}, (value) => ${materialRegistry}.includes(value)
    );
    document.documentElement.dataset.neoverseMaterial = material;
  })();
</script>`;
}

const label = (text: LocalizedText) =>
  `<span data-startup-language="en">${text.en}</span><span data-startup-language="zh">${text.zh}</span>`;

const handoff = (key: string, resize = false) =>
  `${layoutHandoffAttribute}="${key}"${resize ? ` ${layoutHandoffResizeAttribute}` : ''}`;

const barClass = 'ui-skeleton skeleton-surface ui-skeleton--rect ui-skeleton--pulse';
const lineBarClass = 'ui-skeleton skeleton-surface ui-skeleton--text ui-skeleton--pulse';

const bar = `<span class="${barClass} playground-startup__bar"></span>`;

const line = (width = '100%') =>
  `<span class="ui-skeleton-line"><span class="${lineBarClass}" style="inline-size:${width}"></span></span>`;

const iconSlot = `<span class="playground-startup__icon-slot">${bar}</span>`;

// Let the same grid and localized labels size the wells before Vue mounts.
function segments(
  options: readonly LocalizedText[] | number,
  {
    variant = 'text',
    toolbar,
    className = '',
  }: {
    variant?: 'icon' | 'language' | 'text';
    toolbar?: string;
    className?: string;
  } = {},
) {
  const option = (text?: LocalizedText) =>
    `<span class="ui-segmented-control__option">${text ? `<span class="ui-segmented-control__label invisible">${label(text)}</span>` : ''}${bar}</span>`;
  const count = typeof options === 'number' ? options : options.length;
  return `<span class="ui-segmented-control ui-segmented-control--rounded ${getSurfaceClass('auto', 'group')} ${toolbar ? 'hidden sm:inline-flex' : className}"
    aria-hidden="true" data-surface="auto" data-neoverse-surface-hover="static" data-variant="${variant}"
    style="--segment-count:${count}" ${toolbar ? handoff(toolbar) : ''}>
    <span class="ui-segmented-control__options">${typeof options === 'number' ? option().repeat(count) : options.map(option).join('')}</span>
  </span>`;
}

const backgroundControl = segments(
  stageBackgrounds.map((id) => appCopy.stageBackground.options[id]),
);
const field = `<span class="ui-input-shell" aria-hidden="true"><span class="ui-input ${getSurfaceClass('auto', 'field')}">${bar}</span></span>`;
const inspectorField = `<div class="grid min-w-0 gap-1"><span class="text-body-sm">${line('48%')}</span>${field}</div>`;

const textBarClass = `${lineBarClass} playground-startup__text`;

const inlineBar = (width: string) =>
  `<span class="${barClass} playground-startup__bar inline-block align-middle" style="inline-size:${width}"></span>`;

const preview = `<p role="status" class="sr-only">${label(appCopy.loadingPreview)}</p>
  <div class="playground-preview-skeleton" aria-hidden="true"></div>`;

const overview = appCopy.overview;
const startupFamilies = startupCatalogue();
const sample = startupFamilies
  .find((family) => family.id === 'surfaces')
  ?.pages.find((page) => page.id === 'materials-surface');
if (sample?.canvas !== 'stage') throw new Error('Missing the overview Surface specimen.');

const inspectorPlaceholder = (text: LocalizedText) =>
  `<p class="text-body-sm"><span class="${textBarClass}">${label(text)}</span></p>`;

const parts = `<template data-part="block"><span class="${barClass}"></span></template>
  <template data-part="family">
    <section class="playground-explorer__section">
      <h3 class="playground-explorer__heading">
        <span class="playground-explorer__section-toggle">
          <span class="playground-explorer__section-label"></span>
          <span class="playground-explorer__count"></span>
          ${inlineBar('var(--neoverse-icon-size-sm)')}
        </span>
      </h3>
      <ul class="playground-explorer__specimens"></ul>
    </section>
  </template>
  <template data-part="leaf">
    <li><span class="playground-explorer__link playground-explorer__leaf ui-navigation-item ui-navigation-item--wrap ui-action ui-action--md">
      <span class="ui-navigation-item__label"></span>
    </span></li>
  </template>
  <template data-part="code"><code><span class="${textBarClass}"></span></code></template>
  <template data-part="editable">${inspectorPlaceholder(inspectorCopy.editable)}</template>
  <template data-part="readonly">${inspectorPlaceholder(inspectorCopy.fixedSpecimen)}</template>
  <template data-part="states"><section>
    <h3 class="playground-inspector__label">${label(inspectorCopy.states)}</h3>
    ${inspectorPlaceholder(inspectorCopy.statesDescription)}
  </section></template>
  <template data-part="field">${inspectorField}</template>
  <template data-part="toggle"><span class="playground-startup__toggle">${line('56%')}</span></template>
  <template data-part="group"><h4 class="playground-inspector__label">${line('42%')}</h4></template>
  <template data-part="caption"><span class="text-caption">${line('36%')}</span></template>
  <template data-part="slider"><div class="grid gap-1">
    <span class="text-body-sm">${line('52%')}</span>
    <span class="playground-startup__zoom-range">${bar}</span>
  </div></template>
  <template data-part="reset"><span class="playground-startup__action">${bar}</span></template>`;

const sampleClasses = Object.fromEntries(
  ([...showcaseSurfaces, 'solid', 'frosted'] as const).map((surface) => [
    surface,
    getSurfaceClass(surface, 'panel'),
  ]),
);

// Keep catalogue strings in JSON, never HTML or selectors derived from the URL.
const catalogue = JSON.stringify(startupFamilies).replaceAll('<', '\\u003c');
const startupLayout = `<script data-startup-layout>
  (${applyStartupLayout.toString()})(
    ${catalogue}, (${catalogueSecondary.toString()}),
    ${JSON.stringify({ overview: defaultOverviewBackground, stage: defaultStageBackground })},
    ${JSON.stringify(sampleClasses)}
  );
</script>`;

function panel(side: 'explorer' | 'inspector', body: string) {
  const explorer = side === 'explorer';
  const title = explorer ? appCopy.navigation.label : inspectorCopy.label;
  return `<aside class="playground-shell__panel playground-shell__${side} ui-drawer ui-surface-floating ${startupDrawerSurface}" data-modal="false" ${surfaceAttributes} ${explorer ? '' : 'data-startup-for="overview stage"'}>
    <div class="ui-scroll-top">
      <header class="playground-shell__panel-header ui-scroll-top__header">
        <div class="playground-shell__panel-title">
          <h2 class="text-title-sm font-title text-primary">${label(title)}</h2>
        </div>
        ${explorer ? field + segments(5, { className: 'playground-explorer__domains ui-segmented-control--stretch' }) : ''}
      </header>
      <div class="playground-shell__panel-body playground-${side} ui-scroll-top__viewport ui-scrollbar-gutter" data-scrollbar-target ${explorer ? handoff('explorer-body') : ''} aria-hidden="true">${body}</div>
    </div>
    ${explorer ? `<footer class="playground-explorer__totals" aria-hidden="true">${inlineBar('26%')}${inlineBar('32%')}</footer>` : ''}
  </aside>`;
}

/** Noninteractive first-paint shell reusing UI skeleton primitives and matching live layout metrics. */
export const workspaceStartupMarkup = `<template data-startup-shell>
<div class="playground-shell" data-playground-startup>
  <header class="playground-shell__toolbar ui-surface ui-surface-floating ${panelSurface}" ${surfaceAttributes}>
    <div class="playground-shell__identity">
      <span class="playground-startup__menu" aria-hidden="true">${bar}</span>
      <span class="playground-shell__brand-wordmark text-primary" role="img" aria-label="${appCopy.brand.en}"></span>
      <h1 class="playground-shell__name text-label-sm font-label text-secondary sm:text-label-lg">Playground</h1>
    </div>
    <div class="playground-shell__toolbar-actions" aria-hidden="true">
      <span class="playground-shell__fps playground-startup__fps text-code text-secondary" ${handoff('toolbar-fps')}><span>FPS</span><span class="playground-shell__fps-value">—</span></span>
      <span class="playground-startup__compact flex sm:hidden">${iconSlot.repeat(3)}</span>
      ${segments(themeModes.length, { variant: 'icon', toolbar: 'toolbar-theme' })}
      ${segments(
        materials.map((id) => materialCatalog[id].shortName),
        { toolbar: 'toolbar-material' },
      )}
      ${segments(Object.values(appCopy.language.options), { variant: 'language', toolbar: 'toolbar-language' })}
      <span class="playground-startup__menu" data-startup-for="overview stage">${bar}</span>
    </div>
  </header>
  ${panel(
    'explorer',
    `
      <span class="playground-startup__nav-row playground-explorer__overview">${inlineBar('48%')}</span>
      ${labDomains
        .map(
          (domain) => `<div class="playground-explorer__domain-group" data-domain="${domain.id}">
            <p class="playground-explorer__domain-eyebrow">${label(domain.label)}</p>
          </div>`,
        )
        .join('')}
  `,
  )}
  <main class="playground-shell__workspace" data-scrollbar-target>
    <div class="playground-stage" data-startup-for="overview stage">
      <div class="playground-stage__chrome" ${handoff('stage-chrome')}>
        <div class="playground-stage__identity">
          <p class="playground-stage__label text-label-sm font-label text-secondary" data-startup-for="stage"><span aria-hidden="true"></span>${label(appCopy.previewStage)}</p>
          <p class="playground-stage__label text-label-sm font-label text-secondary" data-startup-for="overview"><span aria-hidden="true"></span>${label(appCopy.navigation.overview)}</p>
          <span class="playground-stage__grip" data-startup-for="stage" aria-hidden="true"></span>
          <div class="playground-stage__zoom" data-startup-for="stage" aria-hidden="true">
            ${iconSlot}
            <span class="playground-startup__zoom-range">${bar}</span>
            <span class="ui-button ui-button--sm playground-stage__zoom-value"><span class="${textBarClass}">100%</span></span>
            ${iconSlot}
          </div>
        </div>
        <div class="playground-stage__background">
          <span class="hidden sm:inline" data-startup-for="overview" aria-hidden="true">${label(appCopy.stageBackground.caption)}</span>
          ${backgroundControl}
        </div>
      </div>
      <section class="playground-overview-hero" data-startup-for="overview">
        <header class="playground-stage__heading playground-overview-hero__intro" ${handoff('hero-intro', true)}>
          <h2 class="text-primary">${label(overview.compare)}</h2>
          <p class="text-secondary">${label(overview.compareHint)}</p>
          <div class="playground-overview-hero__actions" aria-hidden="true">
            <span class="ui-button ui-button--md playground-startup__button">
              <span class="invisible">${label(overview.button)}</span><span class="playground-startup__trailing"></span>
              <span class="${barClass}"></span>
            </span>
            <span class="ui-button ui-button--md playground-startup__button">
              <span class="invisible">${label(overview.surface)}</span><span class="${barClass}"></span>
            </span>
          </div>
        </header>
        <div class="playground-overview-hero__stage" ${handoff('hero-stage')} aria-hidden="true">
          <div class="playground-overview-hero__sample ui-surface" ${surfaceAttributes}>
            <div class="playground-overview-hero__engraving">
              <span class="playground-shell__brand-wordmark"></span>${inlineBar('var(--neoverse-space-7)')}
            </div>
            <div class="playground-overview-hero__caption">
              <h3>${inlineBar('4em')}<span data-startup-language="zh">${inlineBar('6em')}</span></h3>
              ${inlineBar('3em')}
            </div>
          </div>
        </div>
      </section>
      <section class="playground-stage__specimen" data-startup-for="stage">
        <header class="playground-stage__heading" data-startup-heading ${handoff('stage-heading', true)}>
          <p class="text-label-sm font-label text-secondary" data-startup-family></p>
          <h2 class="playground-stage__specimen-title text-heading font-heading tracking-heading text-primary"></h2>
        </header>
        <div class="playground-stage__specimen-content" ${handoff('stage-content')}>${preview}</div>
      </section>
    </div>
    <div class="playground-docs mx-auto w-full" data-startup-for="docs">
      <section class="playground-docs__page">
        <header class="playground-docs__heading" data-startup-heading ${handoff('docs-heading', true)}>
          <div class="playground-docs__heading-row">
            <div class="playground-docs__heading-copy">
              <span class="text-label font-label text-secondary" data-startup-family></span>
              <h2 class="playground-docs__title font-heading text-primary"></h2>
            </div>
            <div class="playground-scroll-strip playground-docs__backdrop" aria-hidden="true">
              ${backgroundControl}
            </div>
          </div>
          <p class="max-w-reading-wide text-body-md text-secondary" data-startup-description></p>
        </header>
        <div class="playground-docs__body" ${handoff('docs-body')}>${preview}</div>
      </section>
    </div>
  </main>
  ${panel(
    'inspector',
    `
      <section data-startup-for="overview" ${handoff('inspector-info', true)}>
        <h3>${label(overview.current)}</h3>
        <p class="playground-overview-inspector__name">
          ${label(sample.label)}<span data-startup-language="zh" lang="en">${sample.label.en}</span>
        </p>
        <dl>
          <dt>${label(overview.api)}</dt>
          <dd><code><span class="${textBarClass}">${sample.apis[0]}</span></code></dd>
          <dt>${label(overview.preset)}</dt>
          <dd><code><span class="${textBarClass}" data-startup-preset></span></code></dd>
        </dl>
      </section>
      <section data-startup-for="overview" ${handoff('inspector-props')}>
        <h3 data-startup-tier-label>${label(overview.tier)}</h3>
        <h3 data-startup-optics-label>${label(overview.optics)}</h3>
        ${segments(
          showcaseSurfaces.map((surface) => glassMaterial.tiers[showcaseTiers[surface]]),
          { className: 'ui-segmented-control--stretch' },
        )}
        <dl>
          <dt>${label(overview.blur)}</dt><dd>${inlineBar('5ch')}</dd>
          <dt>${label(overview.saturation)}</dt><dd>${inlineBar('4ch')}</dd>
        </dl>
      </section>
      <section data-startup-for="overview">
        <h3>${label(inspectorCopy.packages)}</h3>
        ${sample.packages
          .map(
            (name) =>
              `<p class="playground-overview-inspector__package">${inlineBar('1rem')}<code><span class="${textBarClass}">${name}</span></code></p>`,
          )
          .join('')}
      </section>
      <p data-startup-for="overview" class="playground-overview-inspector__hint">
        ${inlineBar('1rem')}<span>${label(overview.hint)}</span>
      </p>
      <section data-startup-for="stage" ${handoff('inspector-info', true)}>
        <h3 class="playground-inspector__label">${label(inspectorCopy.information)}</h3>
        <p class="text-title-sm font-title"><span class="${textBarClass}" data-inspector-label></span></p>
        <dl class="playground-inspector__details text-body-sm">
          <dt>${label(inspectorCopy.family)}</dt>
          <dd><span class="${textBarClass}" data-inspector-family></span></dd>
          <dt>${label(inspectorCopy.selectionId)}</dt>
          <dd><code><span class="${textBarClass}" data-inspector-id></span></code></dd>
          <dt>${label(inspectorCopy.apis)}</dt><dd class="flex flex-wrap gap-x-2 gap-y-1" data-inspector-apis></dd>
          <dt>${label(inspectorCopy.packages)}</dt><dd class="flex flex-wrap gap-x-2 gap-y-1" data-inspector-packages></dd>
        </dl>
        <span class="playground-startup__action">${bar}</span>
      </section>
      <section data-startup-for="stage" data-startup-properties ${handoff('inspector-props')}>
        <h3 class="playground-inspector__label">${label(inspectorCopy.properties)}</h3>
      </section>
  `,
  )}
  ${parts}
</div></template>${startupLayout}`;
