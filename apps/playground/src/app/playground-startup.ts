import { layoutHandoffAttribute, layoutHandoffResizeAttribute } from '@neoverse-ui/motion';
import {
  defaultMaterial,
  getSurfaceClass,
  layoutBreakpoints,
  type Material,
  materials,
} from '@neoverse-ui/tokens';
import {
  isLocale,
  type Locale,
  type LocalizedText,
  resolveWorkspaceLocale,
} from '../content/locale';
import { appCopy, localized } from '../content/playground-content';
import { defaultStageBackground, stageBackgrounds } from '../features/stage/stage-background';
import { selectInitialMaterialMode } from '../runtime/material-runtime';
import { playgroundPreferencesKey, readPreferences } from '../runtime/playground-preferences';
import type { ThemeMode } from '../runtime/playground-types';
import {
  defaultThemeMode,
  isReloadNavigation,
  selectInitialThemeMode,
  themeModes,
} from '../runtime/theme-runtime';
import {
  compositionStageHashes,
  docsCanvasHashes,
  stageCanvasHashes,
  wideDocsCanvasHashes,
} from './startup-canvas';

const desktopQuery = `(min-width: ${layoutBreakpoints.xl}px)`;
const materialRegistry = JSON.stringify(materials);
const startupToolbarSurface = getSurfaceClass('auto', 'panel');
const startupDrawerSurface = getSurfaceClass('auto', 'panel');

const inspectorCopy = {
  information: localized('Information', '信息'),
  properties: localized('Properties', '属性'),
} as const;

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
    root.toggleAttribute('data-startup-persistent', matchMedia(${JSON.stringify(desktopQuery)}).matches);
    const docsHashes = ${JSON.stringify(docsCanvasHashes)};
    const wideDocsHashes = ${JSON.stringify(wideDocsCanvasHashes)};
    const stageHashes = ${JSON.stringify(stageCanvasHashes)};
    const compositionHashes = ${JSON.stringify(compositionStageHashes)};
    let hash = location.hash.slice(1);
    try {
      hash = decodeURIComponent(hash);
    } catch {}
    const docsCanvas = docsHashes.includes(hash);
    const stageCanvas = !docsCanvas && stageHashes.includes(hash);
    root.dataset.startupCanvas = docsCanvas ? 'docs' : stageCanvas ? 'stage' : 'overview';
    if (docsCanvas) {
      root.dataset.startupDocsWidth = wideDocsHashes.includes(hash) ? 'wide' : 'reading';
    } else if (stageCanvas) {
      root.dataset.startupStage = compositionHashes.includes(hash) ? 'composition' : 'component';
    }
    const backgrounds = ${JSON.stringify(stageBackgrounds)};
    root.dataset.startupBackground = docsCanvas
      ? 'canvas'
      : backgrounds.includes(preferences.stageBackground)
        ? preferences.stageBackground
        : ${JSON.stringify(defaultStageBackground)};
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

const barClass = 'ui-skeleton skeleton-surface ui-skeleton--rect ui-skeleton--static';
const lineBarClass = 'ui-skeleton skeleton-surface ui-skeleton--text ui-skeleton--static';

const bar = `<span class="${barClass} playground-startup__bar"></span>`;

const line = (width = '100%') =>
  `<span class="ui-skeleton-line"><span class="${lineBarClass}" style="inline-size:${width}"></span></span>`;

const lines = (count: number, className = '') =>
  `<span class="ui-skeleton-lines${className ? ` ${className}` : ''}">${`<span class="ui-skeleton-line"><span class="${lineBarClass}"></span></span>`.repeat(count)}</span>`;

const iconSlot = `<span class="playground-startup__icon-slot">${bar}</span>`;

const familyRow = (width: string) =>
  `<div class="playground-explorer__section"><span class="playground-startup__family-row"><span class="${barClass} playground-startup__bar" style="inline-size:${width}"></span></span></div>`;

const inspectorField = `<div class="grid min-w-0 gap-1"><span class="text-body-sm">${line('48%')}</span><span class="playground-startup__control">${bar}</span></div>`;

const docsCard = `<div class="playground-startup__docs-card">
  <span class="text-title-sm font-title">${line('34%')}</span>
  ${lines(2, 'text-body-sm')}
  <div class="playground-startup__docs-grid">
    <span class="${barClass} playground-startup__block"></span>
    <span class="${barClass} playground-startup__block"></span>
  </div>
</div>`;

const panelHeading = (text: LocalizedText, explorer = false) =>
  `<header class="playground-shell__panel-header">
    <div class="playground-shell__panel-title">
      <h2 class="text-title-sm font-title text-primary">${label(text)}</h2>
    </div>
    ${
      explorer
        ? `<div class="playground-startup__search" aria-hidden="true">${bar}</div>
    <div class="playground-startup__options playground-startup__domains" aria-hidden="true">${bar.repeat(5)}</div>`
        : ''
    }
  </header>`;

/** Noninteractive first-paint shell reusing UI skeleton primitives and matching live layout metrics. */
export const workspaceStartupMarkup = `<div class="playground-shell" data-playground-startup>
  <header class="playground-shell__toolbar ui-surface ${startupToolbarSurface}" data-surface="auto" data-neoverse-surface-hover="static">
    <div class="playground-shell__identity">
      <span class="playground-startup__menu" aria-hidden="true">${bar}</span>
      <span class="playground-shell__brand-wordmark text-primary" role="img" aria-label="${appCopy.brand.en}"></span>
      <h1 class="playground-shell__name text-label-lg font-label text-secondary">${label(appCopy.designLab)}</h1>
    </div>
    <div class="playground-shell__toolbar-actions" aria-hidden="true">
      <span class="playground-shell__fps playground-startup__fps text-code text-secondary" ${handoff('toolbar-fps')}><span>FPS</span><span class="playground-shell__fps-value">—</span></span>
      <span class="playground-startup__compact flex sm:hidden">${iconSlot.repeat(3)}</span>
      <span class="playground-startup__options playground-startup__options--icon hidden sm:inline-flex" ${handoff('toolbar-theme')}>${bar.repeat(themeModes.length)}</span>
      <span class="playground-startup__options playground-startup__options--material hidden sm:inline-flex" ${handoff('toolbar-material')}>${bar.repeat(materials.length)}</span>
      <span class="playground-startup__options playground-startup__options--language hidden sm:inline-flex" ${handoff('toolbar-language')}>${bar.repeat(2)}</span>
      <span class="playground-startup__menu playground-startup__inspector-trigger">${bar}</span>
    </div>
  </header>
  <aside class="playground-shell__panel playground-shell__explorer ${startupDrawerSurface}" data-surface="auto" data-neoverse-glass-edge-stroke data-neoverse-surface-hover="static">
    ${panelHeading(appCopy.navigation.label, true)}
    <div class="playground-shell__panel-body playground-explorer" ${handoff('explorer-body')} aria-hidden="true">
      <span class="playground-startup__nav-row playground-explorer__overview"><span class="${barClass} playground-startup__bar" style="inline-size:48%"></span></span>
      <div class="playground-explorer__domain-group">
        <span class="playground-explorer__domain-eyebrow">${line('36%')}</span>
        ${familyRow('72%')}${familyRow('62%')}${familyRow('58%')}${familyRow('48%')}
      </div>
      <div class="playground-explorer__domain-group">
        <span class="playground-explorer__domain-eyebrow">${line('44%')}</span>
        ${familyRow('64%')}${familyRow('54%')}${familyRow('68%')}${familyRow('52%')}${familyRow('60%')}
      </div>
    </div>
  </aside>
  <main class="playground-shell__workspace scrollbar-immersive">
    <div class="playground-stage" data-startup-view="stage">
      <div class="playground-stage__chrome" ${handoff('stage-chrome')}>
        <div class="playground-stage__identity">
          <p class="playground-stage__label text-label-sm font-label text-secondary"><span aria-hidden="true"></span>${label(appCopy.previewStage)}</p>
          <span class="playground-startup__grip" aria-hidden="true"></span>
          <div class="playground-startup__zoom" aria-hidden="true">
            ${iconSlot}
            <span class="playground-startup__zoom-range">${bar}</span>
            <span class="playground-startup__zoom-value">${bar}</span>
            ${iconSlot}
          </div>
        </div>
        <span class="playground-startup__options playground-startup__stage-options" aria-hidden="true">${bar.repeat(stageBackgrounds.length)}</span>
      </div>
      <section class="playground-overview-hero" data-startup-body="overview">
        <header class="playground-stage__heading playground-overview-hero__intro" ${handoff('hero-intro', true)}>
          <p class="text-label-sm font-label text-secondary">${label(appCopy.overview.eyebrow)}</p>
          <h2 class="text-primary font-heading tracking-heading">${label(appCopy.overview.title)}</h2>
          <p class="max-w-reading text-body-lg text-secondary">${label(appCopy.overview.description)}</p>
          <p class="text-caption tabular-nums text-secondary" aria-hidden="true">${line('11rem')}</p>
        </header>
        <div class="playground-overview-hero__stage" ${handoff('hero-stage')} aria-hidden="true">
          <span class="text-label-sm font-label">${line('5.5rem')}</span>
          <div class="playground-overview-hero__sample playground-startup__card grid gap-4 rounded-card p-5">
            <div class="grid gap-1">
              <span class="text-title-sm font-title">${line('8.5rem')}</span>
              ${lines(2, 'text-body-sm')}
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="${barClass} playground-startup__button"></span>
              <span class="${barClass} playground-startup__button"></span>
            </div>
          </div>
          <span class="playground-startup__options playground-startup__hero-options">${bar.repeat(2)}</span>
        </div>
      </section>
      <section class="playground-stage__specimen" data-startup-body="specimen">
        <header class="playground-stage__heading" ${handoff('stage-heading', true)}>
          <span class="text-label-sm font-label" aria-hidden="true">${line('7.5rem')}</span>
          <span class="playground-stage__specimen-title text-heading font-heading tracking-heading" aria-hidden="true">${line('min(15rem, 70%)')}</span>
        </header>
        <div class="playground-stage__specimen-content" ${handoff('stage-content')}>
          <p role="status" class="sr-only">${label(appCopy.loadingPreview)}</p>
          <div class="playground-startup__specimen-box" aria-hidden="true">
            <span class="text-title-sm">${line('48%')}</span>
            <span class="text-body-sm">${line('74%')}</span>
          </div>
        </div>
      </section>
    </div>
    <div class="playground-docs mx-auto w-full" data-startup-view="docs">
      <section class="playground-docs__page">
        <header class="playground-docs__heading" ${handoff('docs-heading', true)}>
          <div class="playground-docs__heading-row">
            <div class="playground-docs__heading-copy" aria-hidden="true">
              <span class="text-label font-label">${line('7rem')}</span>
              <span class="playground-docs__title font-heading">${line('min(17rem, 70%)')}</span>
            </div>
            <div class="playground-scroll-strip playground-docs__backdrop" aria-hidden="true">
              <span class="playground-startup__options playground-startup__stage-options">${bar.repeat(stageBackgrounds.length)}</span>
            </div>
          </div>
          <div class="max-w-reading-wide" aria-hidden="true">${lines(2, 'text-body-md')}</div>
        </header>
        <div class="playground-docs__body" ${handoff('docs-body')}>
          <p role="status" class="sr-only">${label(appCopy.loadingPreview)}</p>
          <div class="playground-startup__docs-stack" aria-hidden="true">${docsCard}${docsCard}</div>
        </div>
      </section>
    </div>
  </main>
  <aside class="playground-shell__panel playground-shell__inspector ${startupDrawerSurface}" data-surface="auto" data-neoverse-glass-edge-stroke data-neoverse-surface-hover="static">
    ${panelHeading(appCopy.inspector.label)}
    <div class="playground-shell__panel-body playground-inspector" aria-hidden="true">
      <section ${handoff('inspector-info', true)}>
        <h3 class="playground-inspector__label">${label(inspectorCopy.information)}</h3>
        <div data-startup-inspector="overview">${lines(2, 'text-body-sm')}</div>
        <div class="grid gap-3" data-startup-inspector="stage">
          <span class="text-title-sm font-title">${line('56%')}</span>
          <dl class="playground-inspector__details text-body-sm">
            <dt>${line('3.5rem')}</dt><dd>${line('64%')}</dd>
            <dt>${line('5.2rem')}</dt><dd>${line('76%')}</dd>
            <dt>${line('6rem')}</dt><dd>${line('54%')}</dd>
            <dt>${line('4.5rem')}</dt><dd>${line('78%')}</dd>
          </dl>
          <span class="playground-startup__action">${bar}</span>
        </div>
      </section>
      <section ${handoff('inspector-props')}>
        <h3 class="playground-inspector__label">${label(inspectorCopy.properties)}</h3>
        <div data-startup-inspector="overview">${lines(2, 'text-body-sm')}</div>
        <div class="grid gap-3" data-startup-inspector="stage">
          ${lines(2, 'text-body-sm')}
          ${inspectorField}
          ${inspectorField}
        </div>
      </section>
    </div>
  </aside>
</div>`;
