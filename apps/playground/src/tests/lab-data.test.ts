import { expect, test } from 'bun:test';

import { cssVariables } from '@neoverse-ui/tokens';
import {
  compositionStageHashes,
  docsCanvasHashes,
  stageCanvasHashes,
  wideDocsCanvasHashes,
} from '../app/startup-canvas';
import {
  componentContracts,
  contractLabSummary,
  frameworkParityNames,
  interactionContracts,
} from '../catalogue/compositions/contract-lab';
import {
  layoutRoleTokens,
  primitiveRadiusTokens,
  semanticRadiusTokens,
  typographyTokens,
} from '../catalogue/foundations/lab-data';
import { localize, moduleCopy } from '../content/playground-content';
import {
  canvasForSpecimen,
  canvasKinds,
  familyForSpecimen,
  familyPages,
  labDomains,
  labFamilies,
  labModules,
  labSpecimens,
  resolveGalleryHash,
  resolveLabHash,
  type SpecimenId,
  specimenById,
  specimenKinds,
  specimensForFamily,
} from '../features/catalogue/lab-modules';

const radiusVariableNames = (tokens: { variable: string }[]) =>
  tokens.map((token) => token.variable);

test('classifies semantic radius aliases outside the base scale', () => {
  const primitiveVariables = radiusVariableNames(primitiveRadiusTokens);
  const semanticVariables = radiusVariableNames(semanticRadiusTokens);
  const semanticAliasVariables = [
    cssVariables.radius.pill,
    cssVariables.radius.control,
    cssVariables.radius.controlInner,
    cssVariables.radius.controlCompact,
    cssVariables.radius.card,
    cssVariables.radius.panel,
  ];

  for (const variable of semanticAliasVariables) {
    expect(primitiveVariables).not.toContain(variable);
    expect(semanticVariables).toContain(variable);
  }
});

test('keeps semantic typography family roles visible in the Design Lab token specimen', () => {
  const variables = typographyTokens.flatMap((token) => token.variables);

  expect(variables).toContain(cssVariables.typography.family.display);
  expect(variables).toContain(cssVariables.typography.family.body);
  expect(variables).toContain(cssVariables.typography.code.fontFamily);
});

test('keeps semantic page layout roles visible in the Design Lab token specimen', () => {
  const variables = layoutRoleTokens.map((token) => token.variable);
  const classes = layoutRoleTokens.map((token) => token.className);

  expect(variables).toEqual(
    expect.arrayContaining([
      cssVariables.layout.page.maxWidth,
      cssVariables.layout.contentMaxWidth,
      cssVariables.layout.reading.width,
      cssVariables.layout.reading.wideWidth,
      cssVariables.layout.sidebar.width,
      cssVariables.layout.sidebar.drawerWidth,
      cssVariables.layout.headerMinHeight,
    ]),
  );
  expect(classes).toEqual(
    expect.arrayContaining([
      'max-w-page',
      'max-w-content',
      'max-w-reading',
      'max-w-reading-wide',
      'w-sidebar',
      'w-sidebar-drawer',
      'min-h-header',
    ]),
  );
});

test('keeps every browsable page in exactly one family', () => {
  const listed = Object.values(familyPages).flat();

  expect(new Set(listed).size).toBe(listed.length);
  for (const page of labSpecimens) {
    if ('browse' in page && page.browse === false) continue;
    expect(familyForSpecimen(page.id), page.id).toBeDefined();
  }
  for (const pageId of listed) expect(specimenById(pageId), pageId).toBeDefined();
});

test('orders Explorer families from foundations and components to scenes and lab tooling', () => {
  expect(labDomains.map((domain) => domain.id)).toEqual([
    'foundations',
    'components',
    'compositions',
    'lab',
  ]);
  expect(labFamilies.map((family) => family.id)).toEqual([
    'foundations',
    'layout-elevation',
    'materials',
    'motion',
    'actions',
    'forms',
    'navigation',
    'overlays',
    'feedback',
    'data-display',
    'surfaces',
    'content',
    'terminal',
    'reading-scenes',
    'workspace-scenes',
    'lab',
  ]);
  expect(labFamilies.filter((family) => family.kind === 'utility')).toHaveLength(1);
  expect(labFamilies.at(-1)?.kind).toBe('utility');

  for (const family of labFamilies) {
    expect(localize(family.label, 'en')).not.toBe('');
    expect(localize(family.label, 'zh')).not.toBe('');
    expect(localize(family.description, 'en')).not.toBe('');
    expect(localize(family.description, 'zh')).not.toBe('');
    expect(specimensForFamily(family.id).length).toBeGreaterThan(0);
  }
  const labels = labFamilies.map((family) => localize(family.label, 'en'));
  expect(new Set(labels).size).toBe(labels.length);
});

test('keeps lab pages free of component APIs', () => {
  const tooling = labFamilies.find((family) => family.kind === 'utility');
  expect(tooling).toBeDefined();

  for (const page of specimensForFamily(tooling?.id ?? 'lab')) {
    expect(
      page.apiNames.filter((name) => name.startsWith('Ui')),
      page.id,
    ).toEqual([]);
  }
});

test('keeps family pages on the family canvas', () => {
  for (const family of labFamilies) {
    for (const page of specimensForFamily(family.id)) {
      expect(familyForSpecimen(page.id)?.id, page.id).toBe(family.id);
    }
  }
  expect([...new Set(labFamilies.map((family) => family.canvas))].sort()).toEqual(
    [...canvasKinds].sort(),
  );
});

test('keeps every composition scene localized in both supported locales', () => {
  const sceneIds = [
    'controlCluster',
    'projectCard',
    'floatingToolbar',
    'docsArticleHeader',
    'docsNavigationGroup',
    'docsContentSurface',
    'docsToolbar',
    'reading',
    'dataManagement',
    'formsAuth',
    'mediaGallery',
    'workspaceLayout',
    'settingsPanel',
  ] as const;
  const scenes = moduleCopy.composition.scenes;

  expect(Object.keys(scenes)).toEqual(Array.from(sceneIds));

  for (const sceneId of sceneIds) {
    const scene = scenes[sceneId];
    expect(localize(scene.label, 'en')).not.toBe('');
    expect(localize(scene.label, 'zh')).not.toBe('');
    expect(localize(scene.description, 'en')).not.toBe('');
    expect(localize(scene.description, 'zh')).not.toBe('');
  }
});

test('keeps every specimen kind represented in the catalogue registry', () => {
  expect([...new Set(labSpecimens.map((specimen) => specimen.kind))].sort()).toEqual(
    [...specimenKinds].sort(),
  );
});

test('routes layout reflow to Motion and the page shell to Layout', () => {
  expect(familyForSpecimen('layout-reflow')?.id).toBe('motion');
  expect(familyForSpecimen('layout-app-shell')?.id).toBe('layout-elevation');
});

test('keeps the foundation page set represented in the catalogue registry', () => {
  expect(
    labSpecimens
      .filter((specimen) => specimen.kind === 'foundation')
      .map((specimen) => specimen.id),
  ).toEqual([
    'foundation-colors',
    'foundation-semantic-colors',
    'foundation-typography',
    'foundation-layout-shape',
    'layout-shape-spacing',
    'layout-primitives',
    'layout-split-pane',
    'layout-container-query',
    'layout-app-shell',
    'layout-schema',
    'layout-shape-radius',
    'layout-shape-border',
    'layout-shape-shadow',
    'foundation-motion',
    'foundation-motion-presence',
    'foundation-motion-playground',
    'foundation-motion-disclosure',
    'foundation-motion-declarative',
    'layout-reflow',
    'foundation-motion-page',
  ]);
});

test('keeps page ids unique, localized, and resolvable to their family', () => {
  const ids = labSpecimens.map((specimen) => specimen.id);
  expect(new Set(ids).size).toBe(ids.length);

  for (const specimen of labSpecimens) {
    expect(localize(specimen.label, 'en')).not.toBe('');
    expect(localize(specimen.label, 'zh')).not.toBe('');
    const family = familyForSpecimen(specimen.id);
    if (family === undefined) {
      expect(resolveLabHash(specimen.id)).toBeNull();
      continue;
    }
    expect(resolveLabHash(specimen.id)).toEqual({
      familyId: family.id,
      specimenId: specimen.id,
      canvas: ('canvas' in specimen ? specimen.canvas : undefined) ?? family.canvas,
      canonicalHash: specimen.id,
    });
  }
});

test('routes only family pages and keeps old module hashes for the frame', () => {
  for (const family of labFamilies) {
    for (const page of specimensForFamily(family.id)) {
      expect(resolveLabHash(page.id)).toEqual({
        familyId: family.id,
        specimenId: page.id as SpecimenId,
        canvas: page.canvas ?? family.canvas,
        canonicalHash: page.id,
      });
    }
  }

  for (const module of labModules) {
    expect(resolveLabHash(module.id), module.id).toBeNull();
    const gallery = resolveGalleryHash(module.id);
    if (module.canvas === 'stage' && module.component !== undefined) {
      expect(gallery, module.id).toEqual({ moduleId: module.id, canonicalHash: module.id });
    } else {
      expect(gallery, module.id).toBeNull();
    }
  }

  expect(resolveLabHash('forms-choice-controls')).toBeNull();
  expect(resolveGalleryHash('foundation-prose')).toBeNull();
});

test('registers Divider only on its canonical inspection page', () => {
  const dividers = labSpecimens.filter((specimen) =>
    specimen.apiNames.some((apiName) => apiName === 'UiDivider'),
  );
  expect(dividers.map((specimen) => specimen.id)).toEqual(['content-divider']);
  expect(resolveLabHash('content-divider')?.canvas).toBe('stage');
  expect(resolveLabHash('data-display-divider')).toBeNull();
});

test('registers Code Block only on its canonical inspection page', () => {
  const codeBlocks = labSpecimens.filter((specimen) =>
    specimen.apiNames.some((apiName) => apiName === 'UiCodeBlock'),
  );
  expect(codeBlocks.map((specimen) => specimen.id)).toEqual(['content-code-block']);
  expect(resolveLabHash('content-code-block')?.canvas).toBe('stage');
  expect(resolveLabHash('data-display-code-block')).toBeNull();
});

test('keeps the pre-paint route layout caches equal to the catalogue', () => {
  const allPages = labFamilies.flatMap((family) => specimensForFamily(family.id));
  const docsPages = allPages.filter((page) => canvasForSpecimen(page.id) === 'docs');
  const wideDocsPages = docsPages.filter((page) => page.width === 'wide');
  const stagePages = allPages.filter((page) => canvasForSpecimen(page.id) === 'stage');
  const compositionPages = stagePages.filter((page) => page.kind === 'composition');

  expect(docsPages.map((page) => page.id).sort()).toEqual([...docsCanvasHashes].sort());
  expect(wideDocsPages.map((page) => page.id).sort()).toEqual([...wideDocsCanvasHashes].sort());
  expect(stagePages.map((page) => page.id).sort()).toEqual([...stageCanvasHashes].sort());
  expect(compositionPages.map((page) => page.id).sort()).toEqual(
    [...compositionStageHashes].sort(),
  );
  for (const page of docsPages) {
    expect(page.description, page.id).toBeDefined();
  }
});

test('keeps public Vue components discoverable from the specimen catalogue', async () => {
  const source = await Bun.file(
    new URL('../../../../packages/vue/src/index.ts', import.meta.url),
  ).text();
  const publicComponents = [...source.matchAll(/export \{ default as (Ui[A-Za-z]+) \}/g)]
    .map((match) => match[1])
    .filter((value): value is string => value !== undefined)
    .sort();
  const coveredComponents: string[] = [
    ...new Set<string>(labSpecimens.flatMap((specimen) => [...specimen.apiNames])),
  ].sort();

  expect(coveredComponents).toEqual(publicComponents);
});

test('maps every component contract to at least one stable catalogue specimen', () => {
  for (const component of componentContracts) {
    const specimens = labSpecimens.filter((specimen) =>
      specimen.apiNames.some((apiName) => apiName === component.name),
    );
    expect(specimens.length, component.name).toBeGreaterThan(0);
  }
});

test('keeps release visual and Canonical Shared coverage derived from the component contracts', () => {
  const releaseVisual = componentContracts.filter((component) => component.visual === 'release');
  const canonicalShared = componentContracts.filter(
    (component) => component.track === 'canonical-shared',
  );

  expect(releaseVisual).toHaveLength(contractLabSummary.releaseVisual);
  expect(canonicalShared).toHaveLength(contractLabSummary.canonicalShared);
  expect(frameworkParityNames.size).toBe(contractLabSummary.frameworkParity);
});

test('keeps interaction contracts attached to real specimens and stable state/check ids', () => {
  for (const contract of interactionContracts) {
    const specimen = specimenById(contract.specimenId);
    expect(specimen).toBeDefined();
    for (const apiName of contract.apiNames) {
      expect(specimen?.apiNames.includes(apiName), `${contract.specimenId}:${apiName}`).toBe(true);
    }
    expect(new Set(contract.states).size).toBe(contract.states.length);
    expect(new Set(contract.checks).size).toBe(contract.checks.length);
  }
});
