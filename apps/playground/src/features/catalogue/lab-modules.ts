import type { Component } from 'vue';
import { lazyComponent, preloadComponent, preloadPreview } from '../../app/lazy-component';
import { type LocalizedText, localized, moduleCopy } from '../../content/playground-content';
import type { FocusedPreview } from '../specimens/lab-specimen-config';
import { compositionSpecimens } from './composition-specimens';
import { contentSpecimens } from './content-specimens';
import { controlOverlaySpecimens } from './control-overlay-specimens';
import { expansionSpecimens } from './expansion-specimens';
import { familyPages } from './family-pages';
import { foundationSpecimens } from './foundation-specimens';
import { dataDisplayTopSpecimens, formAndSurfaceBottomSpecimens } from './input-display-specimens';
import {
  type CanvasKind,
  type DocsWidthKind,
  type FamilyId,
  type LabFamilyEntry,
  labFamilies,
} from './lab-families';
import { layoutSpecimens } from './layout-specimens';
import { motionModules, motionSpecimens } from './motion-specimens';
import { readingSpecimens } from './reading-specimens';
import { selectionSpecimens } from './selection-specimens';

export { familyPages } from './family-pages';
export {
  type CanvasKind,
  canvasKinds,
  type DocsWidthKind,
  type DomainId,
  docsWidthKinds,
  type FamilyId,
  type FamilyKind,
  type LabFamily,
  type LabFamilyEntry,
  labDomains,
  labFamilies,
} from './lab-families';

const CardModule = lazyComponent(() => import('../../catalogue/materials/CardModule.vue'));
const CompositionModule = lazyComponent(
  () => import('../../catalogue/compositions/CompositionModule.vue'),
);
const ConsumerParityModule = lazyComponent(
  () => import('../../catalogue/compositions/ConsumerParityModule.vue'),
);
const ControlsModule = lazyComponent(() => import('../../catalogue/controls/ControlsModule.vue'));
const DataDisplayModule = lazyComponent(
  () => import('../../catalogue/display/DataDisplayModule.vue'),
);
const DockModule = lazyComponent(() => import('../../catalogue/controls/DockModule.vue'));
const FormsModule = lazyComponent(() => import('../../catalogue/forms/FormsModule.vue'));
const GiscusModule = lazyComponent(() => import('../../catalogue/compositions/GiscusModule.vue'));
const MaterialsModule = lazyComponent(
  () => import('../../catalogue/materials/MaterialsModule.vue'),
);
const OverlaysModule = lazyComponent(() => import('../../catalogue/overlays/OverlaysModule.vue'));
const ScrollbarModule = lazyComponent(() => import('../../catalogue/display/ScrollbarModule.vue'));
const StatusFeedbackModule = lazyComponent(
  () => import('../../catalogue/feedback/StatusFeedbackModule.vue'),
);
const TerminalModule = lazyComponent(() => import('../../catalogue/terminal/TerminalModule.vue'));

type LabModuleShape = {
  id: string;
  label: LocalizedText;
  description: LocalizedText;
} & ({ canvas: 'stage'; component: Component } | { canvas: 'docs' });

/**
 * Frame-only QA galleries kept for optical and contract fixtures. They are not
 * Explorer entries: the Design Lab navigates component pages through
 * `labFamilies`, so old module hashes never become a second taxonomy.
 */
export const labModules = [
  {
    id: 'colors',
    label: moduleCopy.colors.label,
    description: moduleCopy.colors.description,
    canvas: 'docs',
  },
  {
    id: 'typography',
    label: moduleCopy.typography.label,
    description: moduleCopy.typography.description,
    canvas: 'docs',
  },
  {
    id: 'layout-shape',
    label: moduleCopy.layoutShape.label,
    description: moduleCopy.layoutShape.description,
    canvas: 'docs',
  },
  ...motionModules,
  {
    id: 'materials',
    label: moduleCopy.materials.label,
    description: moduleCopy.materials.description,
    canvas: 'stage',
    component: MaterialsModule,
  },
  {
    id: 'shadow',
    label: moduleCopy.shadow.label,
    description: moduleCopy.shadow.description,
    canvas: 'docs',
  },
  {
    id: 'controls',
    label: moduleCopy.controls.label,
    description: moduleCopy.controls.description,
    canvas: 'stage',
    component: ControlsModule,
  },
  {
    id: 'overlays',
    label: moduleCopy.overlays.label,
    description: moduleCopy.overlays.description,
    canvas: 'stage',
    component: OverlaysModule,
  },
  {
    id: 'dock',
    label: moduleCopy.dock.label,
    description: moduleCopy.dock.description,
    canvas: 'stage',
    component: DockModule,
  },
  {
    id: 'status-feedback',
    label: moduleCopy.statusFeedback.label,
    description: moduleCopy.statusFeedback.description,
    canvas: 'stage',
    component: StatusFeedbackModule,
  },
  {
    id: 'forms',
    label: moduleCopy.forms.label,
    description: moduleCopy.forms.description,
    canvas: 'stage',
    component: FormsModule,
  },
  {
    id: 'data-display',
    label: moduleCopy.dataDisplay.label,
    description: moduleCopy.dataDisplay.description,
    canvas: 'stage',
    component: DataDisplayModule,
  },
  {
    id: 'card',
    label: moduleCopy.card.label,
    description: moduleCopy.card.description,
    canvas: 'stage',
    component: CardModule,
  },
  {
    id: 'scrollbar',
    label: moduleCopy.scrollbar.label,
    description: moduleCopy.scrollbar.description,
    canvas: 'stage',
    component: ScrollbarModule,
  },
  {
    id: 'terminal',
    label: localized('Terminal', '终端'),
    description: localized(
      'Terminal presentation, input, and output composition.',
      '终端外观、输入与输出组合。',
    ),
    canvas: 'stage',
    component: TerminalModule,
  },
  {
    id: 'composition',
    label: moduleCopy.composition.label,
    description: moduleCopy.composition.description,
    canvas: 'stage',
    component: CompositionModule,
  },
  {
    id: 'consumer-parity',
    label: moduleCopy.consumerParity.label,
    description: moduleCopy.consumerParity.description,
    canvas: 'stage',
    component: ConsumerParityModule,
  },
  {
    id: 'giscus',
    label: moduleCopy.giscus.label,
    description: moduleCopy.giscus.description,
    canvas: 'stage',
    component: GiscusModule,
  },
] as const satisfies readonly LabModuleShape[];

export type ModuleId = (typeof labModules)[number]['id'];
export type LabModule = (typeof labModules)[number];
export type StageLabModule = Extract<LabModule, { canvas: 'stage' }>;
export type DocsLabModule = Extract<LabModule, { canvas: 'docs' }>;

export const specimenKinds = ['foundation', 'component', 'composition'] as const;
export type SpecimenKind = (typeof specimenKinds)[number];

export interface LabSpecimen {
  readonly id: string;
  readonly label: LocalizedText;
  readonly description?: LocalizedText;
  readonly apiNames: readonly string[];
  readonly tags: readonly string[];
  readonly kind: SpecimenKind;
  readonly preview: FocusedPreview;
  readonly browse?: boolean;
  readonly canvas?: CanvasKind;
  readonly width?: DocsWidthKind;
}

export const labSpecimens = [
  ...dataDisplayTopSpecimens,
  ...foundationSpecimens,
  ...contentSpecimens,
  ...expansionSpecimens,
  ...readingSpecimens,
  ...selectionSpecimens,
  ...layoutSpecimens,
  ...motionSpecimens,
  ...controlOverlaySpecimens,
  ...formAndSurfaceBottomSpecimens,
  ...compositionSpecimens,
] as const satisfies readonly LabSpecimen[];

export type SpecimenId = (typeof labSpecimens)[number]['id'];

export function isModuleId(value: unknown): value is ModuleId {
  return typeof value === 'string' && labModules.some((module) => module.id === value);
}

export function isSpecimenId(value: unknown): value is SpecimenId {
  return typeof value === 'string' && labSpecimens.some((specimen) => specimen.id === value);
}

export function isStageModule(module: LabModule | undefined): module is StageLabModule {
  return module?.canvas === 'stage';
}

export function isDocsModule(module: LabModule | undefined): module is DocsLabModule {
  return module?.canvas === 'docs';
}

export function moduleById(id: string): LabModule | undefined {
  return labModules.find((module) => module.id === id);
}

export function specimenById(id: string): LabSpecimen | undefined {
  return labSpecimens.find((specimen) => specimen.id === id);
}

const familyByPage = new Map<SpecimenId, FamilyId>(
  (Object.entries(familyPages) as [FamilyId, readonly SpecimenId[]][]).flatMap(
    ([familyId, pageIds]) => pageIds.map((pageId) => [pageId, familyId] as const),
  ),
);

export function familyById(id: string): LabFamilyEntry | undefined {
  return labFamilies.find((family) => family.id === id);
}

export function familyForSpecimen(specimenId: string): LabFamilyEntry | undefined {
  const familyId = familyByPage.get(specimenId as SpecimenId);
  return familyId === undefined ? undefined : familyById(familyId);
}

export function canvasForSpecimen(specimenId: string): CanvasKind | undefined {
  const specimen = specimenById(specimenId);
  const family = familyForSpecimen(specimenId);
  if (specimen === undefined || family === undefined) return undefined;
  return specimen.canvas ?? family.canvas;
}

export function specimensForFamily(familyId: FamilyId): readonly LabSpecimen[] {
  return familyPages[familyId].flatMap((pageId) => {
    const specimen = specimenById(pageId);
    return specimen === undefined ? [] : [specimen];
  });
}

/** Pages the Explorer may link to; aggregate fixtures stay out of the tree. */
export function browsableSpecimensForFamily(familyId: FamilyId): readonly LabSpecimen[] {
  return specimensForFamily(familyId).filter((specimen) => specimen.browse !== false);
}

export interface ResolvedLabHash {
  readonly familyId: FamilyId;
  readonly specimenId: SpecimenId;
  readonly canvas: CanvasKind;
  readonly canonicalHash: string;
}

export function resolveLabHash(hash: string): ResolvedLabHash | null {
  const normalized = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!isSpecimenId(normalized)) return null;

  const family = familyForSpecimen(normalized);
  const canvas = canvasForSpecimen(normalized);
  if (family === undefined || canvas === undefined) return null;

  return {
    familyId: family.id,
    specimenId: normalized,
    canvas,
    canonicalHash: normalized,
  };
}

/** Old module hashes stay available only to the isolated QA frame. */
export interface ResolvedGalleryHash {
  readonly moduleId: ModuleId;
  readonly canonicalHash: string;
}

export function resolveGalleryHash(hash: string): ResolvedGalleryHash | null {
  const normalized = hash.startsWith('#') ? hash.slice(1) : hash;
  if (normalized === 'motion') {
    return { moduleId: 'motion-presence', canonicalHash: 'motion-presence' };
  }
  if (!isModuleId(normalized)) return null;
  const module = moduleById(normalized);
  return module?.canvas === 'stage' && module.component !== undefined
    ? { moduleId: normalized, canonicalHash: normalized }
    : null;
}

export async function preloadLabRoute(
  rawHash: string,
  options: { frame?: boolean } = {},
): Promise<void> {
  const stripped = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
  let decoded = stripped;
  try {
    decoded = decodeURIComponent(stripped);
  } catch {
    decoded = stripped;
  }

  const resolved = resolveLabHash(decoded);
  if (resolved !== null) {
    await preloadPreview(specimenById(resolved.specimenId)?.preview);
    return;
  }

  if (options.frame) {
    const gallery = resolveGalleryHash(decoded);
    const module = gallery === null ? undefined : moduleById(gallery.moduleId);
    if (module?.canvas === 'stage' && module.component !== undefined) {
      await preloadComponent(module.component);
      return;
    }
    const fallback = labModules.find(
      (entry) => entry.canvas === 'stage' && entry.component !== undefined,
    );
    if (fallback?.canvas === 'stage') await preloadComponent(fallback.component);
  }
}
