import { h, type VNode } from 'vue';
import { lazyComponent, withPreload } from '../../app/lazy-component';
import { type Locale, localize, moduleCopy } from '../../content/playground-content';
import LabSpecimenHeader from '../../features/stage/LabSpecimenHeader.vue';
import {
  borderWidthTokens,
  type NamedToken,
  primitiveRadiusTokens,
  primitiveShadowTokens,
  semanticShadowTokens,
} from './lab-data';
import TokenRow from './TokenRow.vue';

const ColorPalettesExample = lazyComponent(() => import('./ColorPalettesExample.vue'));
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
  preview: 'radius' | 'border' | 'shadow',
): VNode {
  return h(
    'div',
    { class: ['playground-token-grid', previewWidth] },
    tokens.map(({ label, variable }) =>
      h(TokenRow, { key: variable, label, locale, variable, preview }),
    ),
  );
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
  (locale: Locale): VNode => h(ProseExample, { locale, class: previewWidth }),
  ProseExample,
);

export const layoutShape = withPreload((locale: Locale): VNode => {
  const groups = [
    { label: moduleCopy.spacing.label, render: () => h(SpacingExample, { locale, kind: 'scale' }) },
    { label: moduleCopy.radius.label, render: radius },
    { label: moduleCopy.border.label, render: border },
  ];
  return h(
    'div',
    { class: ['grid gap-grid', previewWidth] },
    groups.map(({ label, render }) =>
      h('section', { key: label.en, class: 'grid min-w-0 gap-3' }, [
        h(LabSpecimenHeader, { title: localize(label, locale) }),
        render(locale),
      ]),
    ),
  );
}, SpacingExample);

export const spacing = withPreload(
  (locale: Locale): VNode =>
    h(
      'div',
      { class: ['grid gap-grid', previewWidth] },
      (['aliases', 'primitive'] as const).map((group) => {
        const { label, description } = moduleCopy.spacing[group];
        return h('section', { key: group, class: 'grid min-w-0 gap-3' }, [
          h(LabSpecimenHeader, {
            title: localize(label, locale),
            description: localize(description, locale),
          }),
          h(SpacingExample, { locale, kind: group === 'primitive' ? 'scale' : 'usage' }),
        ]);
      }),
    ),
  SpacingExample,
);

export function radius(locale: Locale): VNode {
  return tokenGrid(locale, primitiveRadiusTokens, 'radius');
}

export function border(locale: Locale): VNode {
  return tokenGrid(locale, borderWidthTokens, 'border');
}

export function shadowPrimitive(locale: Locale): VNode {
  return tokenGrid(locale, primitiveShadowTokens, 'shadow');
}

export function shadowAlias(locale: Locale): VNode {
  return tokenGrid(locale, semanticShadowTokens, 'shadow');
}

export const scrollbar = withPreload(
  (locale: Locale): VNode => h(ScrollbarViewportExample, { locale, class: previewWidth }),
  ScrollbarViewportExample,
);
