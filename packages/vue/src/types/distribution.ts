import type { DistributionItem, DistributionVariant } from '@neoverse-ui/tokens';

/** Provide an ordered distribution and a caption for its total */
export interface DistributionProps {
  items: readonly DistributionItem[];
  label: string;
  variant?: DistributionVariant;
}
