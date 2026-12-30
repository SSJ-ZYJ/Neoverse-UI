import { defaultMaterial, materialAttribute } from '@neoverse-ui/tokens';
import { appCopy, isLocale, type Locale, localize } from '../content/playground-content';
import { readMaterialFromSearch } from '../runtime/material-runtime';
import { defaultThemeMode, isFrameTheme, readThemeModeFromSearch } from '../runtime/theme-runtime';
import {
  renderMaterialStartupScript,
  renderWorkspaceStartupScript,
  workspaceStartupMarkup,
} from './playground-startup';
import { framePageTitle, renderStaticFrameStartupScript } from './static-frame-startup';

const builtAssets = {
  stylesheet: '/styles.css',
  scopedStylesheet: '/scoped.css',
  workspaceStylesheet: '/assets/workspace.css',
  playground: '/assets/playground.js',
  'react-fixture': '/assets/react-fixture.js',
};

type DocumentAssets = Omit<typeof builtAssets, 'scopedStylesheet'> & { scopedStylesheet?: string };

type DocumentRoute = { entry: 'playground' | 'react-fixture'; html: string } | { error: string };

export const resolvePlaygroundDocument = (
  url: URL,
  assets: DocumentAssets = builtAssets,
  { staticSite = false }: { staticSite?: boolean } = {},
): DocumentRoute | undefined => {
  const frame = url.pathname === '/frame';
  const react = url.pathname === '/react-fixture';
  const site = url.pathname === '/';
  const shell = url.pathname === '/playground' || url.pathname === '/playground/';
  if (!site && !shell && !frame && !react) return undefined;

  const queryLocale = url.searchParams.get('lang');
  const explicitLocale = isLocale(queryLocale) ? queryLocale : undefined;
  const locale: Locale = explicitLocale ?? 'en';
  const explicitTheme = readThemeModeFromSearch(url.search);
  const theme = explicitTheme ?? defaultThemeMode;
  const explicitMaterial = readMaterialFromSearch(url.search);
  if (frame && !isFrameTheme(theme)) {
    return { error: localize(appCopy.frame.invalidTheme, locale) };
  }
  const entry = react ? 'react-fixture' : 'playground';
  const title = site
    ? appCopy.brand.en
    : react
      ? 'Neoverse UI React Fixture'
      : frame && isFrameTheme(theme)
        ? framePageTitle(locale, theme)
        : localize(appCopy.pageTitle, locale);
  const scopedStylesheet = react ? undefined : assets.scopedStylesheet;
  const root = react ? 'react-root' : 'app';
  const workspace = react
    ? ''
    : ` data-playground-view="${site ? 'site' : frame ? 'frame' : 'shell'}"`;
  const startupScript =
    shell || site
      ? renderWorkspaceStartupScript(explicitTheme, explicitLocale, explicitMaterial)
      : renderMaterialStartupScript(explicitMaterial);
  const workspaceLink = react
    ? ''
    : `<link rel="stylesheet" href="${assets.workspaceStylesheet}" />`;

  const initialMaterial = explicitMaterial ?? defaultMaterial;

  return {
    entry,
    html: `<!doctype html>
<html lang="${locale === 'zh' ? 'zh-CN' : 'en'}" data-theme="${theme}" ${materialAttribute}="${initialMaterial}"${workspace}>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${site ? `<script>if (location.hash && !location.hash.startsWith('#/')) location.replace('/playground' + location.search + location.hash)</script>` : ''}
    ${startupScript}
    <title>${title}</title>
    ${staticSite && frame ? renderStaticFrameStartupScript() : ''}
    ${scopedStylesheet === undefined ? '' : `<link rel="stylesheet" href="${scopedStylesheet}" />`}
    ${workspaceLink}
    <link rel="stylesheet" href="${assets.stylesheet}" data-playground-stylesheet />
  </head>
  <body class="min-h-screen bg-surface-canvas font-sans text-primary antialiased">
    <div id="${root}">${shell ? workspaceStartupMarkup : ''}</div>
    <script type="module" src="${assets[entry]}"></script>
  </body>
</html>`,
  };
};
