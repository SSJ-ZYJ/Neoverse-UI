import type { LocalizedText } from '../content/locale';
import {
  type DocsWidthKind,
  type DomainId,
  type FamilyId,
  labFamilies,
  specimensForFamily,
} from '../features/catalogue/lab-modules';
import { inspectorGroups, inspectorPackages } from '../features/inspector/inspector-details';
import type { FocusedPreview } from '../features/specimens/lab-specimen-config';
import { type PreviewLayout, previewLayout } from '../features/stage/preview-layout';

type StartupPage = {
  id: string;
  label: LocalizedText;
  layout: PreviewLayout;
  browse: boolean | undefined;
} & (
  | { canvas: 'docs'; width: DocsWidthKind; description: LocalizedText }
  | {
      canvas: 'stage';
      composition: boolean;
      apis: readonly string[];
      packages: readonly string[];
      editor: { controls: string[]; note: LocalizedText | undefined } | undefined;
    }
);

export type StartupCatalogue = {
  id: FamilyId;
  domain: DomainId;
  label: LocalizedText;
  pages: StartupPage[];
}[];

function inspectorLayout(preview: FocusedPreview) {
  if (typeof preview === 'function') return undefined;
  const session = preview.createSession();
  const controls: string[] = [];
  if (session.supportsMaterialScope) controls.push('field');
  for (const [group, fields] of inspectorGroups(session)) {
    if (group) controls.push('group');
    for (const field of fields) {
      if (field.kind === 'boolean') controls.push('toggle');
      else if (field.kind === 'number' && field.editor === 'slider') controls.push('slider');
      else controls.push('field');
      if (field.inherits && field.kind !== 'select') controls.push('caption');
    }
  }
  return { controls, note: session.note };
}

/** Project the catalogue once, without sending renderers, sessions or option lists to the page. */
export function startupCatalogue(): StartupCatalogue {
  return labFamilies.map((family) => ({
    id: family.id,
    domain: family.domain,
    label: family.label,
    pages: specimensForFamily(family.id).map((page) => {
      const common = {
        id: page.id,
        label: page.label,
        browse: page.browse,
        layout: previewLayout(page, family),
      };
      return (page.canvas ?? family.canvas) === 'docs'
        ? {
            ...common,
            canvas: 'docs' as const,
            width: page.width ?? 'reading',
            description: page.description ?? family.description,
          }
        : {
            ...common,
            canvas: 'stage' as const,
            composition: page.kind === 'composition',
            apis: page.apiNames,
            packages: inspectorPackages(page.apiNames),
            editor: inspectorLayout(page.preview),
          };
    }),
  }));
}
