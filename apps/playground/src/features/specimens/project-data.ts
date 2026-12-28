import {
  type DetailListProps,
  type DistributionProps,
  type DistributionVariant,
  type ProfileCardProps,
  UiBadge,
  UiButton,
  UiDetailList,
  UiDistribution,
  UiProfileCard,
} from '@neoverse-ui/vue';
import { h } from 'vue';
import { release, reviewer, reviews } from '../../catalogue/display/project-data';
import { localized } from '../../content/playground-content';
import LabIcon from '../workspace/LabIcon.vue';
import { defineSpecimen } from './lab-specimen-config';
import { surfaceLabel, surfaceOptions, variantLabel } from './shared';

/** Compare the same review queue as shares of the total or relative to the largest count */
export const distribution = defineSpecimen<
  DistributionProps,
  { variant: DistributionVariant; empty: boolean }
>()({
  initialProps: {},
  initialState: () => ({ variant: 'ring', empty: false }),
  controls: {
    state: {
      variant: {
        kind: 'select',
        label: variantLabel,
        options: [
          { value: 'ring', label: localized('Ring', '环图') },
          { value: 'bars', label: localized('Bars', '条形图') },
        ],
      },
      empty: { kind: 'boolean', label: localized('Zero counts', '全部为零') },
    },
  },
  render: ({ locale, state, setState }) => {
    const next = state.variant === 'ring' ? 'bars' : 'ring';
    const period = state.empty ? 'empty' : 'current';
    return h('div', { class: 'grid w-full min-w-0 max-w-container-sm gap-4' }, [
      h(UiDistribution, {
        'data-contract-reviews': '',
        'data-contract-state': period,
        label: reviews.label[locale],
        variant: state.variant,
        items: reviews[locale][period],
      }),
      h('div', { class: 'flex flex-wrap justify-center gap-2' }, [
        h(
          UiButton,
          {
            size: 'sm',
            variant: 'secondary',
            'data-contract-review-view': '',
            onClick: () => setState('variant', next),
          },
          () => reviews[next][locale],
        ),
        h(
          UiButton,
          {
            size: 'sm',
            variant: 'ghost',
            'data-contract-review-counts': '',
            onClick: () => setState('empty', !state.empty),
          },
          () => (state.empty ? reviews.restore : reviews.clear)[locale],
        ),
      ]),
    ]);
  },
});

/** Let the containing workspace choose a portrait or row without merging the two actions */
export const profileCard = defineSpecimen<ProfileCardProps, { follow: boolean; mute: boolean }>()({
  initialProps: { name: reviewer.name, layout: 'responsive', tone: 'accent', surface: 'auto' },
  initialState: () => ({ follow: false, mute: false }),
  controls: {
    props: {
      name: { kind: 'text', label: localized('Name', '姓名') },
      layout: {
        kind: 'select',
        label: localized('Layout', '布局'),
        options: [
          { value: 'responsive', label: localized('Responsive', '响应式') },
          { value: 'row', label: localized('Row', '横排') },
          { value: 'column', label: localized('Column', '竖排') },
        ],
      },
      tone: {
        kind: 'select',
        label: localized('Avatar tone', '头像色调'),
        options: [
          { value: 'accent', label: localized('Accent', '强调') },
          { value: 'info', label: localized('Info', '信息') },
          { value: 'success', label: localized('Success', '成功') },
          { value: 'warning', label: localized('Warning', '警告') },
          { value: 'neutral', label: localized('Neutral', '中性') },
        ],
      },
      surface: { kind: 'select', label: surfaceLabel, options: surfaceOptions },
    },
    state: {
      follow: { kind: 'boolean', label: reviewer.follow },
      mute: { kind: 'boolean', label: reviewer.mute },
    },
  },
  render: ({ locale, props, state, setState }) =>
    h('div', { class: 'ui-layout-query-scope w-full', 'data-contract-profile-scope': '' }, [
      h(
        UiProfileCard,
        {
          ...props,
          name: props.name ?? reviewer.name,
          subtitle: reviewer.subtitle[locale],
          description: reviewer.description[locale],
          class: 'mx-auto max-w-container-sm',
          'data-contract-profile': '',
        },
        {
          status: () =>
            h(UiBadge, { variant: 'success', size: 'sm' }, () => reviewer.available[locale]),
          actions: () =>
            (['follow', 'mute'] as const).map((action) =>
              h(
                UiButton,
                {
                  key: action,
                  size: 'sm',
                  variant: state[action] ? 'primary' : 'secondary',
                  'aria-pressed': state[action],
                  'data-contract-state': state[action] ? 'active' : 'default',
                  'data-contract-profile-action': action,
                  onClick: () => setState(action, !state[action]),
                },
                () => reviewer[action][locale],
              ),
            ),
        },
      ),
    ]),
});

/** Pair a native heading with release facts and a locally expandable revision */
export const detailList = defineSpecimen<DetailListProps, { expanded: boolean }>()({
  initialProps: { variant: 'rows', align: 'center', inset: false },
  initialState: () => ({ expanded: false }),
  controls: {
    props: {
      variant: {
        kind: 'select',
        label: variantLabel,
        options: [
          { value: 'rows', label: localized('Rows', '逐行') },
          { value: 'grid', label: localized('Grid', '网格') },
        ],
      },
      align: {
        kind: 'select',
        label: localized('Alignment', '对齐方式'),
        options: [
          { value: 'baseline', label: localized('Baseline', '基线') },
          { value: 'center', label: localized('Center', '居中') },
        ],
      },
      inset: { kind: 'boolean', label: localized('Inset', '内缩') },
    },
    state: { expanded: { kind: 'boolean', label: release.show } },
  },
  render: ({ locale, props, state, setState }) =>
    h('section', { class: 'grid w-full min-w-0 max-w-container-sm gap-3' }, [
      h(
        'h2',
        {
          class: 'ui-section-title ui-section-title--neutral text-title-md font-title text-primary',
        },
        [h(LabIcon, { name: 'folder' }), release.title[locale]],
      ),
      h(
        UiDetailList,
        { ...props, 'data-contract-release': '', 'aria-label': release.title[locale] },
        () => [
          h('div', [h('dt', release.owner[locale]), h('dd', reviewer.name)]),
          h('div', [h('dt', release.version[locale]), h('dd', '2.4.0')]),
          h('div', [
            h('dt', release.revision[locale]),
            h('dd', [
              h('code', state.expanded ? release.identifier : release.identifier.slice(0, 7)),
              ' ',
              h(
                UiButton,
                {
                  variant: 'ghost',
                  size: 'sm',
                  'aria-expanded': state.expanded,
                  'data-contract-state': state.expanded ? 'open' : 'default',
                  onClick: () => setState('expanded', !state.expanded),
                },
                () => (state.expanded ? release.hide : release.show)[locale],
              ),
            ]),
          ]),
        ],
      ),
    ]),
});
