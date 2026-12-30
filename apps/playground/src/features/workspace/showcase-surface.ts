import type { Material } from '@neoverse-ui/tokens';

/** The glass tier is remembered independently of the toolbar material. */
export const showcaseSurfaces = ['glass-subtle', 'glass-elevated'] as const;

export type ShowcaseSurface = (typeof showcaseSurfaces)[number];
export type SampleSurface = ShowcaseSurface | Exclude<Material, 'glass'>;

export const showcaseTiers = {
  'glass-subtle': 'subtle',
  'glass-elevated': 'elevated',
} as const;

export const defaultShowcaseSurface: ShowcaseSurface = 'glass-subtle';

export function isShowcaseSurface(value: unknown): value is ShowcaseSurface {
  return typeof value === 'string' && showcaseSurfaces.some((surface) => surface === value);
}
