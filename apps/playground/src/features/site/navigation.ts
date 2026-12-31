import { localized } from '../../content/playground-content';
import { familyForSpecimen, specimenById } from '../catalogue/lab-modules';
import { examples } from '../usage/examples';
import { type StandardId, standards } from './design-standards';

/** Public navigation reuses the catalogue domains, leaving diagnostics in Playground. */
export const sections = [
  {
    id: 'components',
    label: localized('Components', '组件'),
    intro: localized(
      'Try a component, check its API and copy the Vue or React example.',
      '体验组件交互，查阅 API，复制 Vue 或 React 示例。',
    ),
  },
  {
    id: 'foundations',
    label: localized('Design', '设计规范'),
    intro: localized(
      'Try each rule in a working example, then explore its tokens and components.',
      '在示例中体验设计规则，再查看对应的令牌、组件与场景。',
    ),
  },
  {
    id: 'compositions',
    label: localized('Scenes', '场景'),
    intro: localized(
      'See how components work together in articles, forms and workspaces.',
      '在阅读、表单和工作台中查看组件与材质的搭配。',
    ),
  },
] as const;
export type SiteSection = (typeof sections)[number];

/** Keep dual-listed layout and motion recipes in the directory that opened them. */
export function referenceHref(id: string, design: boolean) {
  return design && examples[id] && familyForSpecimen(id)?.domain === 'foundations'
    ? `#/foundations/view/${id}`
    : `#/view/${id}`;
}

/** A component recipe can also be discovered from a design foundation. */
export function siteRoute(hash: string) {
  const path = hash.slice(2);
  if (path.startsWith('foundations/')) {
    const topic = path.slice('foundations/'.length);
    if (Object.hasOwn(standards, topic)) {
      return {
        section: sections.find((entry) => entry.id === 'foundations'),
        topic: topic as StandardId,
      };
    }
  }
  const design = path.startsWith('foundations/view/');
  const specimen = design
    ? specimenById(path.slice('foundations/view/'.length))
    : path.startsWith('view/')
      ? specimenById(path.slice(5))
      : undefined;
  const family = specimen && familyForSpecimen(specimen.id);
  if (specimen && family && specimen.browse !== false && family.domain !== 'lab') {
    const domain =
      design && family.domain === 'foundations'
        ? family.domain
        : examples[specimen.id]
          ? 'components'
          : family.domain;
    return { section: sections.find((entry) => entry.id === domain), specimen, family };
  }
  return { section: sections.find((entry) => entry.id === path) };
}
