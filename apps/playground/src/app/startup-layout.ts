import type { catalogueSecondary, LocalizedText } from '../content/locale';
import type { StartupCatalogue } from './startup-canvas';

/** Runs inline immediately after the noninteractive shell, before the module entry can load. */
export function applyStartupLayout(
  families: StartupCatalogue,
  secondary: typeof catalogueSecondary,
  backgrounds: { overview: string; stage: string },
  surfaces: Record<string, string>,
) {
  const root = document.documentElement;
  const locale = root.lang === 'zh-CN' ? 'zh' : 'en';
  // Keep the unselected canvas and its columns out of the render tree, even
  // when a streamed document pauses between the template and this script.
  const source = document.querySelector('template[data-startup-shell]') as HTMLTemplateElement;
  const shell = source.content.firstElementChild as HTMLElement;
  const get = (selector: string, parent: ParentNode = shell) =>
    parent.querySelector(selector) as HTMLElement;
  const clone = (name: string) => {
    const template = get(`template[data-part="${name}"]`, shell) as HTMLTemplateElement;
    return get(':first-child', template.content).cloneNode(true) as HTMLElement;
  };
  const fill = (element: HTMLElement, label: LocalizedText, suffix: string) => {
    element.textContent = label[locale];
    const term = secondary(label, locale);
    if (!term) return;
    const text = document.createElement('span');
    text.className = suffix;
    text.lang = 'en';
    text.setAttribute('aria-hidden', 'true');
    text.textContent = term;
    element.append(text);
  };

  let hash = location.hash.slice(1);
  try {
    hash = decodeURIComponent(hash);
  } catch {
    // Keep a malformed fragment unchanged, as the workspace does.
  }
  const current = families.find((family) => family.pages.some((page) => page.id === hash));
  const page = current?.pages.find((entry) => entry.id === hash);
  const canvas = page?.canvas ?? 'overview';
  root.dataset.startupCanvas = canvas;
  root.dataset.startupBackground ??= page ? backgrounds.stage : backgrounds.overview;
  shell.dataset.canvas = canvas;
  const persistent = canvas !== 'overview' && root.hasAttribute('data-startup-persistent');
  shell.toggleAttribute('data-persistent', persistent);
  for (const node of shell.querySelectorAll<HTMLElement>('[data-startup-for]')) {
    if (!node.dataset.startupFor?.split(' ').includes(canvas)) node.remove();
  }

  if (current && page) {
    const heading = get('[data-startup-heading]');
    get('[data-startup-family]', heading).textContent = current.label[locale];
    fill(get('h2', heading), page.label, `playground-${canvas}__title-secondary`);
    if (page.canvas === 'docs') {
      const docs = get('.playground-docs');
      docs.dataset.docsWidth = page.width;
      docs.classList.add(page.width === 'wide' ? 'max-w-page' : 'max-w-reading-wide');
      get('[data-startup-description]', heading).textContent = page.description[locale];
    } else {
      const stage = get('.playground-stage');
      stage.classList.add('playground-stage--focused');
      stage.classList.toggle('playground-stage--composition', page.composition);
    }
    const body = get('.playground-preview-skeleton');
    body.dataset.previewShape = page.layout.shape;
    for (let i = 0; i < page.layout.blocks; i++) body.append(clone('block'));
  } else {
    const surface = root.dataset.startupSurface;
    const sample = get('.playground-overview-hero__sample');
    if (surface && surfaces[surface]) {
      sample.dataset.surface = surface;
      sample.classList.add(...surfaces[surface].split(' '));
      get('[data-startup-preset]').textContent = surface;
    }
    get('.playground-inspector').classList.add('playground-overview-inspector');
    if (root.dataset.neoverseMaterial !== 'glass') {
      get('.playground-overview-inspector .ui-segmented-control').remove();
      get('[data-startup-tier-label]').remove();
    } else {
      get('[data-startup-optics-label]').remove();
    }
  }

  source.replaceWith(shell);
  if (!persistent) return;
  for (const family of families) {
    const pages = family.pages.filter((entry) => entry.browse !== false);
    if (!pages.length) continue;
    const row = clone('family');
    fill(
      get('.playground-explorer__section-label', row),
      family.label,
      'playground-catalogue-label__secondary',
    );
    get('.playground-explorer__count', row).textContent = String(pages.length);
    if (family === current) {
      row.dataset.active = 'true';
      const list = get('ul', row);
      for (const entry of pages) {
        const leaf = clone('leaf');
        fill(
          get('.ui-navigation-item__label', leaf),
          entry.label,
          'playground-catalogue-label__secondary',
        );
        list.append(leaf);
      }
    }
    get(`[data-domain="${family.domain}"]`).append(row);
  }

  if (page?.canvas !== 'stage' || !current) return;
  get('[data-inspector-label]').textContent = page.label[locale];
  get('[data-inspector-family]').textContent = current.label[locale];
  get('[data-inspector-id]').textContent = page.id;
  const codes = (name: string, values: readonly string[]) => {
    const row = get(`[data-inspector-${name}]`);
    if (!values.length) {
      row.previousElementSibling?.remove();
      row.remove();
      return;
    }
    for (const value of values) {
      const code = clone('code');
      get('span', code).textContent = value;
      row.append(code);
    }
  };
  codes('apis', page.apis);
  codes('packages', page.packages);
  const props = get('[data-startup-properties]');
  if (!page.editor) {
    props.append(clone('readonly'));
    props.after(clone('states'));
    return;
  }
  props.append(clone('editable'));
  if (page.editor.note) {
    const note = clone('editable');
    get('span', note).textContent = page.editor.note[locale];
    props.append(note);
  }
  for (const control of page.editor.controls) props.append(clone(control));
  props.append(clone('reset'));
}
