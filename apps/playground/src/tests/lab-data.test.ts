import { expect, test } from 'bun:test';

import { startupCatalogue } from '../app/startup-canvas';
import { componentContracts, interactionContracts } from '../catalogue/compositions/contract-lab';
import { type LocalizedText, localize, moduleCopy } from '../content/playground-content';
import {
  canvasForSpecimen,
  familyForSpecimen,
  familyPages,
  labFamilies,
  labModules,
  labSpecimens,
  resolveGalleryHash,
  resolveLabHash,
  specimenById,
  specimensForFamily,
} from '../features/catalogue/lab-modules';
import { standards } from '../features/site/design-standards';
import { siteRoute } from '../features/site/navigation';
import { examples } from '../features/usage/examples';
import { usageSource } from '../features/usage/usage';

function expectLocalized(text: LocalizedText) {
  expect(localize(text, 'en')).toMatch(/\S/);
  expect(localize(text, 'zh')).toMatch(/\S/);
}

test('keeps every browsable page in exactly one localized Explorer family', () => {
  const listed = Object.values(familyPages).flat();
  expect(new Set(listed).size).toBe(listed.length);
  for (const family of labFamilies) {
    const pages = specimensForFamily(family.id);
    expect(pages.length, family.id).toBeGreaterThan(0);
    expect(pages, family.id).toHaveLength(familyPages[family.id].length);
    for (const page of pages) expect(familyForSpecimen(page.id)?.id, page.id).toBe(family.id);
    expectLocalized(family.label);
    expectLocalized(family.description);
  }
  const labels = labFamilies.map((family) => localize(family.label, 'en'));
  expect(new Set(labels).size).toBe(labels.length);
});

test('keeps the lab utility family last and free of component APIs', () => {
  const tooling = labFamilies.at(-1);
  if (tooling?.kind !== 'utility') throw new Error('The last family must hold lab tools');
  expect(labFamilies.filter((family) => family.kind === 'utility')).toHaveLength(1);

  for (const page of specimensForFamily(tooling.id)) {
    expect(
      page.apiNames.filter((name) => name.startsWith('Ui')),
      page.id,
    ).toEqual([]);
  }
});

test('keeps every composition scene localized in both supported locales', () => {
  for (const scene of Object.values(moduleCopy.composition.scenes)) {
    expectLocalized(scene.label);
    expectLocalized(scene.description);
  }
});

test('design topics open browsable references and reject inherited object keys', () => {
  for (const [topic, guide] of Object.entries(standards)) {
    expect(siteRoute(`#/foundations/${topic}`)).toMatchObject({ topic });
    expect(siteRoute(`#/view/${guide.specimen}`).specimen?.id).toBe(guide.specimen);
  }
  expect(siteRoute('#/foundations/constructor').topic).toBeUndefined();
});

test('keeps page ids unique, localized, and resolvable to their family', () => {
  const ids = labSpecimens.map((specimen) => specimen.id);
  expect(new Set(ids).size).toBe(ids.length);

  for (const specimen of labSpecimens) {
    expectLocalized(specimen.label);
    const family = familyForSpecimen(specimen.id);
    if (family === undefined) {
      expect('browse' in specimen && specimen.browse === false, specimen.id).toBe(true);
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

test('keeps old module hashes exclusive to the frame', () => {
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

test('moved content components resolve only on their canonical inspection page', () => {
  for (const [component, slug] of [
    ['UiDivider', 'divider'],
    ['UiCodeBlock', 'code-block'],
  ] as const) {
    const pages = labSpecimens.filter((page) => page.apiNames.some((name) => name === component));
    expect(pages.map((page) => page.id)).toEqual([`content-${slug}`]);
    expect(resolveLabHash(`content-${slug}`)?.canvas).toBe('stage');
    expect(resolveLabHash(`data-display-${slug}`)).toBeNull();
  }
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

test('the catalogue and both adapter examples cover the published component set', () => {
  const catalogue = new Set<string>();
  const covered = new Set<string>();
  for (const page of labSpecimens) {
    for (const name of page.apiNames) catalogue.add(name);
    const example = examples[page.id];
    const family = familyForSpecimen(page.id);
    if (family?.domain === 'components' && !('browse' in page && page.browse === false)) {
      expect(example, page.id).toBeDefined();
    }
    if (!example) continue;
    const route = siteRoute(`#/view/${page.id}`);
    expect(route.specimen?.id, page.id).toBe(page.id);
    expect(route.section?.id, page.id).toBe('components');
    const components = example.imports.filter((name) => name.startsWith('Ui'));
    for (const name of components) covered.add(name);
    for (const adapter of ['vue', 'react'] as const) {
      const code = usageSource(example, adapter);
      expect(code, page.id).toContain(`@neoverse-ui/${adapter}/index.css`);
      for (const name of components) expect(code, page.id).toContain(`<${name}`);
    }
  }
  const published = new Set(componentContracts.filter((c) => c.vue !== 'none').map((c) => c.name));
  expect(catalogue).toEqual(published);
  expect(covered).toEqual(published);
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
