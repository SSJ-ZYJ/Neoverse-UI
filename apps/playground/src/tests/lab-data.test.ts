import { expect, test } from 'bun:test';

import { cssVariables } from '@neoverse-ui/tokens';
import { startupCatalogue } from '../app/startup-canvas';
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
import { standards } from '../features/site/design-standards';
import { siteRoute } from '../features/site/navigation';
import { examples } from '../features/usage/examples';
import { usageSource } from '../features/usage/usage';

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

test('design topics open browsable references and reject inherited object keys', () => {
  for (const [topic, guide] of Object.entries(standards)) {
    expect(siteRoute(`#/foundations/${topic}`)).toMatchObject({ topic });
    expect(siteRoute(`#/view/${guide.specimen}`).specimen?.id).toBe(guide.specimen);
  }
  expect(siteRoute('#/foundations/constructor').topic).toBeUndefined();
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
    'foundation-hover',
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

test('deep links reserve the catalogue canvas and localized heading before mount', () => {
  const startup = startupCatalogue().flatMap((family) => family.pages);
  const routes = labSpecimens.filter((specimen) => resolveLabHash(specimen.id) !== null);
  expect(startup.map((page) => page.id).sort()).toEqual(routes.map((page) => page.id).sort());
  for (const page of startup) {
    const specimen = specimenById(page.id);
    expect(canvasForSpecimen(page.id), page.id).toBe(page.canvas);
    expect(specimen?.label, page.id).toEqual(page.label);
    if (page.canvas === 'docs') {
      expect(specimen?.description, page.id).toEqual(page.description);
      expect(page.width, page.id).toBe(specimen?.width ?? 'reading');
    } else {
      expect(page.composition, page.id).toBe(specimen?.kind === 'composition');
    }
  }
});

test('the catalogue covers the public Vue component set without stale API names', () => {
  const published = componentContracts.filter((component) => component.vue !== 'none');
  const covered = new Set<string>();
  for (const specimen of labSpecimens) {
    for (const name of specimen.apiNames) covered.add(name);
  }
  expect(covered).toEqual(new Set(published.map((component) => component.name)));
});

test('each public component has a browsable preview and both adapter examples', () => {
  const covered = new Set<string>();
  for (const page of labSpecimens) {
    const example = examples[page.id];
    const family = familyForSpecimen(page.id);
    if (family?.domain === 'components' && !('browse' in page && page.browse === false)) {
      expect(example, page.id).toBeDefined();
    }
    if (!example) continue;
    const route = siteRoute(`#/view/${page.id}`);
    expect(route.specimen?.id, page.id).toBe(page.id);
    expect(route.section?.id, page.id).toBe('components');
    for (const name of example.imports.filter((value) => value.startsWith('Ui'))) {
      for (const adapter of ['vue', 'react'] as const) {
        const code = usageSource(example, adapter);
        expect(code, page.id).toContain(`@neoverse-ui/${adapter}/index.css`);
        expect(code, page.id).toContain(`<${name}`);
      }
      covered.add(name);
    }
  }
  const published = componentContracts.filter((component) => component.vue !== 'none');
  expect(covered).toEqual(new Set(published.map((component) => component.name)));
});

test('framework parity contracts have unique component names', () => {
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
