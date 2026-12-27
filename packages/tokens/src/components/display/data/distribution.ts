/** Expose the distribution geometry and color roles */
export const distributionCssVariables = {
  ringSize: '--neoverse-distribution-ring-size',
  markerSize: '--neoverse-distribution-marker-size',
  track: '--neoverse-distribution-track',
  accent: '--neoverse-distribution-accent',
  secondary: '--neoverse-distribution-secondary',
  tertiary: '--neoverse-distribution-tertiary',
  warning: '--neoverse-distribution-warning',
  neutral: '--neoverse-distribution-neutral',
} as const;

/** Identify a distribution token */
export type DistributionToken = keyof typeof distributionCssVariables;

const tones = ['accent', 'secondary', 'tertiary', 'warning', 'neutral'] as const;

/** Select a theme color for a category */
export type DistributionTone = (typeof tones)[number];

/** Show shares of a total or compare independent counts */
export type DistributionVariant = 'ring' | 'bars';

/** Describe a category with a stable ID and a nonnegative count */
export interface DistributionItem {
  id: string;
  label: string;
  value: number;
  tone?: DistributionTone;
}

/** Keep ring offsets in count units and scale overlapping bars only against the largest count */
export function resolveDistribution(
  items: readonly DistributionItem[],
  variant: DistributionVariant = 'ring',
) {
  let total = 0;
  let maximum = 0;
  const entries = items.map((item, index) => {
    const value = Number.isFinite(item.value) && item.value > 0 ? item.value : 0;
    const offset = total;
    if (variant === 'ring') total += value;
    else maximum = Math.max(maximum, value);
    return {
      id: item.id,
      label: item.label,
      value,
      tone: item.tone ?? (tones[index % tones.length] as DistributionTone),
      offset,
    };
  });
  return { entries, total, maximum: maximum || 1 };
}
