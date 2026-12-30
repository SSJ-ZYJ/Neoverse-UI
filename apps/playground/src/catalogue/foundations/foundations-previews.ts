import { h, type VNode } from 'vue';
import { lazyComponent, withPreload } from '../../app/lazy-component';
import {
  type Locale,
  type LocalizedText,
  localize,
  moduleCopy,
} from '../../content/playground-content';
import LabSpecimenHeader from '../../features/stage/LabSpecimenHeader.vue';
import CornerComparison from './CornerComparison.vue';
import {
  borderStyleTokens,
  borderWidthTokens,
  type NamedToken,
  primitiveRadiusTokens,
  primitiveShadowTokens,
  semanticRadiusTokens,
  semanticShadowTokens,
} from './lab-data';
import TokenRow from './TokenRow.vue';

const ColorPalettesExample = lazyComponent(() => import('./ColorPalettesExample.vue'));
const LayoutPrimitivesExample = lazyComponent(
  () => import('../layout/LayoutPrimitivesExample.vue'),
);
const LayoutQueryExample = lazyComponent(() => import('../layout/LayoutQueryExample.vue'));
const LayoutSchemaExample = lazyComponent(() => import('../layout/LayoutSchemaExample.vue'));
const SplitPaneExample = lazyComponent(() => import('../layout/SplitPaneExample.vue'));
const AppShellExample = lazyComponent(() => import('../layout/AppShellExample.vue'));
const LayoutRolesExample = lazyComponent(() => import('../layout/LayoutRolesExample.vue'));
const ProseExample = lazyComponent(() => import('./ProseExample.vue'));
const ScrollbarViewportExample = lazyComponent(
  () => import('../display/ScrollbarViewportExample.vue'),
);
const SemanticColorsExample = lazyComponent(() => import('./SemanticColorsExample.vue'));
const SpacingExample = lazyComponent(() => import('../layout/SpacingExample.vue'));
const TypographyScaleExample = lazyComponent(() => import('./TypographyScaleExample.vue'));

const previewWidth = 'w-full min-w-0 max-w-reading-wide';

function tokenGrid(
  locale: Locale,
  tokens: readonly NamedToken[],
  preview: 'radius' | 'border' | 'border-style' | 'shadow',
): VNode {
  return h(
    'div',
    { class: ['playground-token-grid', previewWidth] },
    tokens.map(({ label, variable }) =>
      h(TokenRow, { key: variable, label, locale, variable, preview }),
    ),
  );
}

function docsSection(
  locale: Locale,
  id: string,
  title: LocalizedText,
  description: LocalizedText,
  content: VNode,
): VNode {
  return h('section', { id, key: id, class: ['grid min-w-0 scroll-mt-24 gap-3'] }, [
    h(LabSpecimenHeader, {
      title: localize(title, locale),
      description: localize(description, locale),
    }),
    content,
  ]);
}

export const colorPalettes = withPreload(
  (locale: Locale): VNode => h(ColorPalettesExample, { locale, class: previewWidth }),
  ColorPalettesExample,
);

export const semanticColors = withPreload(
  (locale: Locale): VNode => h(SemanticColorsExample, { locale, class: previewWidth }),
  SemanticColorsExample,
);

export const typography = withPreload(
  (locale: Locale): VNode => h(TypographyScaleExample, { locale, class: previewWidth }),
  TypographyScaleExample,
);

export const prose = withPreload(
  (locale: Locale): VNode => h(ProseExample, { locale }),
  ProseExample,
);

export const layoutShape = withPreload((locale: Locale): VNode => {
  const groups = [
    { label: moduleCopy.spacing.label, render: () => h(SpacingExample, { locale, kind: 'scale' }) },
    {
      label: moduleCopy.radius.label,
      render: () => tokenGrid(locale, primitiveRadiusTokens, 'radius'),
    },
    {
      label: moduleCopy.border.label,
      render: () => tokenGrid(locale, borderWidthTokens, 'border'),
    },
  ];
  return h(
    'div',
    { class: ['grid gap-grid', previewWidth] },
    groups.map(({ label, render }) =>
      h('section', { key: label.en, class: 'grid min-w-0 gap-3' }, [
        h(LabSpecimenHeader, { title: localize(label, locale) }),
        render(),
      ]),
    ),
  );
}, SpacingExample);

export const spacing = withPreload(
  (locale: Locale): VNode =>
    h(
      'div',
      { class: ['grid gap-grid', previewWidth] },
      [
        {
          id: 'spacing-alias',
          label: moduleCopy.spacing.aliases.label,
          description: moduleCopy.spacing.aliases.description,
          content: h(SpacingExample, { locale, kind: 'usage' }),
        },
        {
          id: 'layout-role',
          label: moduleCopy.spacing.roles.label,
          description: moduleCopy.spacing.roles.description,
          content: h(LayoutRolesExample, { locale }),
        },
        {
          id: 'spacing-primitive',
          label: moduleCopy.spacing.primitive.label,
          description: moduleCopy.spacing.primitive.description,
          content: h(SpacingExample, { locale, kind: 'scale' }),
        },
      ].map(({ id, label, description, content }) =>
        docsSection(locale, id, label, description, content),
      ),
    ),
  [SpacingExample, LayoutRolesExample],
);

export const layoutPrimitives = withPreload(
  (locale: Locale): VNode => h(LayoutPrimitivesExample, { locale }),
  LayoutPrimitivesExample,
);

export const layoutContainerQuery = withPreload(
  (locale: Locale): VNode => h(LayoutQueryExample, { locale }),
  LayoutQueryExample,
);

export const applicationShell = withPreload(
  (locale: Locale): VNode => h(AppShellExample, { locale }),
  AppShellExample,
);

export const layoutSchema = withPreload(
  (locale: Locale): VNode => h(LayoutSchemaExample, { locale }),
  LayoutSchemaExample,
);

export const layoutSplitPane = withPreload(
  (locale: Locale): VNode => h(SplitPaneExample, { locale }),
  SplitPaneExample,
);

export function radius(locale: Locale): VNode {
  return h('div', { class: ['grid gap-grid', previewWidth] }, [
    docsSection(
      locale,
      'radius-corners',
      moduleCopy.radius.corners.label,
      moduleCopy.radius.corners.description,
      h(CornerComparison, { locale }),
    ),
    docsSection(
      locale,
      'radius-primitive',
      moduleCopy.radius.primitive.label,
      moduleCopy.radius.primitive.description,
      tokenGrid(locale, primitiveRadiusTokens, 'radius'),
    ),
    docsSection(
      locale,
      'radius-alias',
      moduleCopy.radius.aliases.label,
      moduleCopy.radius.aliases.description,
      tokenGrid(locale, semanticRadiusTokens, 'radius'),
    ),
  ]);
}

export function border(locale: Locale): VNode {
  return h('div', { class: ['grid gap-grid', previewWidth] }, [
    docsSection(
      locale,
      'border-width',
      moduleCopy.border.width.label,
      moduleCopy.border.width.description,
      tokenGrid(locale, borderWidthTokens, 'border'),
    ),
    docsSection(
      locale,
      'border-style',
      moduleCopy.border.style.label,
      moduleCopy.border.style.description,
      tokenGrid(locale, borderStyleTokens, 'border-style'),
    ),
  ]);
}

export function shadow(locale: Locale): VNode {
  return h('div', { class: ['grid gap-grid', previewWidth] }, [
    docsSection(
      locale,
      'shadow-primitive',
      moduleCopy.shadow.primitive.label,
      moduleCopy.shadow.primitive.description,
      tokenGrid(locale, primitiveShadowTokens, 'shadow'),
    ),
    docsSection(
      locale,
      'shadow-alias',
      moduleCopy.shadow.aliases.label,
      moduleCopy.shadow.aliases.description,
      tokenGrid(locale, semanticShadowTokens, 'shadow'),
    ),
  ]);
}

export const scrollbar = withPreload(
  (locale: Locale): VNode => h(ScrollbarViewportExample, { locale, class: previewWidth }),
  ScrollbarViewportExample,
);
