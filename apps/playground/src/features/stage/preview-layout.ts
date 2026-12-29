import type { LabFamilyEntry, LabSpecimen } from '../catalogue/lab-modules';

export interface PreviewLayout {
  shape: string;
  blocks: number;
}

/** The pre-paint shell and a pending preview share the same block sequence. */
export function previewLayout(page: LabSpecimen, family: LabFamilyEntry): PreviewLayout {
  const { id } = family;
  if ((page.canvas ?? family.canvas) === 'docs') {
    if (id === 'reading-scenes' || id === 'content') return { shape: 'article', blocks: 9 };
    const { tags } = page;
    if (tags.includes('reduced-transparency')) return { shape: 'projects', blocks: 4 };
    if (tags.includes('preset') || tags.includes('semantic')) {
      return { shape: 'gallery', blocks: 10 };
    }
    if (id === 'materials') return { shape: 'comparison', blocks: 10 };
    if (tags.includes('color')) return { shape: 'palette', blocks: 18 };
    if (tags.includes('typography')) return { shape: 'list', blocks: 10 };
    if (tags.includes('tokens')) return { shape: 'tokens', blocks: 9 };
    if (page.width === 'wide') return { shape: 'workspace', blocks: 4 };
    return { shape: 'example', blocks: 5 };
  }
  if (page.kind === 'composition') {
    return page.tags.includes('card')
      ? { shape: 'card', blocks: 4 }
      : { shape: 'toolbar', blocks: 2 };
  }
  switch (page.apiNames[0]) {
    case 'UiTimeline':
      return { shape: 'timeline', blocks: 9 };
    case 'UiAvatar':
    case 'UiSpinner':
    case 'UiIconButton':
      return { shape: 'icon', blocks: 1 };
    case 'UiCheckbox':
    case 'UiSwitch':
    case 'UiBadge':
    case 'UiTag':
    case 'UiIndicator':
      return { shape: 'compact', blocks: 1 };
    case 'UiSlider':
    case 'UiProgress':
    case 'UiDivider':
      return { shape: 'track', blocks: 1 };
    case 'UiSegmentedControl':
    case 'UiRadioGroup':
    case 'UiTabs':
      return { shape: 'selection', blocks: 3 };
    case 'UiSearchBox':
    case 'UiTable':
    case 'UiDataTable':
    case 'UiTree':
      return { shape: 'list', blocks: 7 };
    case 'UiTextarea':
    case 'UiFileUpload':
    case 'UiCard':
      return { shape: 'card', blocks: 4 };
    case 'UiSurface':
      return { shape: 'message', blocks: 2 };
  }
  if (id === 'actions' || id === 'overlays') return { shape: 'action', blocks: 2 };
  if (id === 'forms' || id === 'navigation') return { shape: 'field', blocks: 1 };
  if (id === 'feedback') return { shape: 'message', blocks: 2 };
  return { shape: 'card', blocks: 4 };
}
