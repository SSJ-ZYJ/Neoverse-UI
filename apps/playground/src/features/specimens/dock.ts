import { type DockProps, UiDock, UiIconButton, UiNavigationItem } from '@neoverse-ui/vue';
import { h } from 'vue';
import { localize, localized, moduleCopy } from '../../content/playground-content';
import {
  followPreviewLink,
  previewDestinationHref,
  readPreviewDestination,
  replacePreviewLocation,
} from '../../runtime/navigation-preview-route';
import { horizontalRails } from '../../runtime/scrollbars';
import LabIcon from '../workspace/LabIcon.vue';
import { defineSpecimen } from './lab-specimen-config';
import {
  glassOptions,
  radius,
  shapeLabel,
  shapeOptions,
  surfaceLabel,
  surfaceScaleOptions,
} from './shared';

const copy = moduleCopy.dock;
const returnToStart = localized('Return to start', '回到起点');
const destinations = [
  {
    value: 'home',
    label: copy.items.home,
    icon: 'home',
    summary: localized('Open your recent work.', '打开最近处理的工作。'),
  },
  {
    value: 'projects',
    label: copy.items.projects,
    icon: 'folder',
    summary: localized('Browse projects in this workspace.', '浏览此工作区的项目。'),
  },
  {
    value: 'focus',
    label: copy.items.focus,
    icon: 'target',
    summary: localized('Return to the task you are focused on.', '回到当前专注的任务。'),
  },
] as const;

type Destination = (typeof destinations)[number]['value'];

/** Preview quick navigation with native destination links and an optional trailing action */
export const dock = defineSpecimen<DockProps, { destination: Destination }>()({
  initialProps: {
    surface: 'auto',
    layout: 'inline',
    compact: false,
    scale: 'md',
    shape: 'rounded',
    navigationIndicator: true,
  },
  initialState: () => {
    const destination = readPreviewDestination('dock');
    return {
      destination: destinations.find((item) => item.value === destination)?.value ?? 'home',
    };
  },
  note: localized(
    'Open a destination or drag the current link. For vertical navigation, use Sidebar.',
    '点击链接或拖动当前项前往其他位置。纵向导航使用侧栏。',
  ),
  controls: {
    props: {
      surface: { kind: 'select', label: surfaceLabel, options: glassOptions },
      layout: {
        kind: 'select',
        label: localized('Item layout', '图文布局'),
        options: [
          { value: 'inline', label: localized('Inline', '左右排列') },
          { value: 'stacked', label: localized('Icon above label', '上图下文') },
        ],
      },
      compact: { kind: 'boolean', label: copy.states.compact.label },
      shape: { kind: 'select', label: shapeLabel, options: shapeOptions },
      radius,
      scale: {
        kind: 'select',
        label: localized('Scale', '缩放档位'),
        options: surfaceScaleOptions,
      },
      navigationIndicator: {
        kind: 'boolean',
        label: localized('Navigation indicator', '导航指示器'),
      },
    },
  },
  render: ({ props, state, setState, locale }) => {
    const destination =
      destinations.find((item) => item.value === state.destination) ?? destinations[0];
    const returnLabel = localize(returnToStart, locale);
    return h('div', { ...horizontalRails, class: 'playground-stage__dock' }, [
      h('div', { class: 'grid w-max min-w-full justify-items-center gap-3 text-center' }, [
        h(
          UiDock,
          {
            ...props,
            widthMotionKey: locale,
            'data-motion-width-stage': '',
            class: 'shrink-0',
            'aria-label': localize(copy.ariaLabel, locale),
          },
          {
            default: () =>
              destinations.map(({ value, label, icon }) => {
                const active = state.destination === value;
                const href = previewDestinationHref('dock', value);
                return h(
                  UiNavigationItem,
                  {
                    key: value,
                    href,
                    label: localize(label, locale),
                    size: 'md',
                    compact: props.compact === true,
                    active,
                    'aria-current': active ? 'location' : undefined,
                    onClick: (event: MouseEvent) => {
                      if (followPreviewLink(event, href)) setState('destination', value);
                    },
                  },
                  { icon: () => h(LabIcon, { name: icon }) },
                );
              }),
            trailing: () =>
              h(
                UiIconButton,
                {
                  label: returnLabel,
                  title: returnLabel,
                  variant: 'ghost',
                  surface: 'none',
                  size: 'sm',
                  onClick: () => {
                    replacePreviewLocation(previewDestinationHref('dock', 'home'));
                    setState('destination', 'home');
                  },
                },
                () => h(LabIcon, { name: 'replay' }),
              ),
          },
        ),
        h('section', { class: 'min-w-0', 'data-contract-dock-destination': state.destination }, [
          h(
            'h3',
            { class: 'text-body-sm font-semibold text-primary' },
            localize(destination.label, locale),
          ),
          h('p', { class: 'text-caption text-secondary' }, localize(destination.summary, locale)),
        ]),
      ]),
    ]);
  },
});
