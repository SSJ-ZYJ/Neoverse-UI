import type { Locale } from '../../content/locale';
import type { SpecimenId } from '../catalogue/lab-modules';
import { displayUsage } from './display.ts';
import { formUsage } from './forms.ts';
import { layoutUsage } from './layout.ts';
import { overlayUsage } from './overlays.ts';
import type { Usage } from './usage';

/** The catalogue owns identity and order; a recipe supplies both the preview and the files. */
const recipes = new Map<Locale, Readonly<Record<string, Usage | undefined>>>();

export function componentExamples(locale: Locale): Readonly<Record<string, Usage | undefined>> {
  const cached = recipes.get(locale);
  if (cached) return cached;
  const entries = {
    ...displayUsage(locale),
    ...formUsage(locale),
    ...layoutUsage(locale),
    ...overlayUsage(locale),
  } satisfies Partial<Record<SpecimenId, Usage>>;
  recipes.set(locale, entries);
  return entries;
}

export const examples = componentExamples('en');
