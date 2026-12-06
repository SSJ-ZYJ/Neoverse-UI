import type { LayoutDirection, ResponsiveValue, SpaceToken } from '@neoverse-ui/tokens';

export const schemaLimits = { bytes: 24_576, depth: 8, nodes: 64, label: 160 } as const;
export const schemaWidths = ['reading', 'wide', 'full'] as const;

type LayoutBranchProps = {
  container: { width: (typeof schemaWidths)[number]; queryScope: boolean };
  grid: {
    columns: ResponsiveValue<number>;
    gap: ResponsiveValue<SpaceToken>;
    responsiveTo: 'viewport' | 'container';
  };
  stack: { direction: ResponsiveValue<LayoutDirection>; gap: ResponsiveValue<SpaceToken> };
  card: Record<string, never>;
};
type LayoutLeafProps = { text: { label: string }; action: { label: string; action: string } };

export type LayoutNode = { id: string } & (
  | {
      [K in keyof LayoutBranchProps]: {
        type: K;
        props: LayoutBranchProps[K];
        children: readonly LayoutNode[];
      };
    }[keyof LayoutBranchProps]
  | { [K in keyof LayoutLeafProps]: { type: K; props: LayoutLeafProps[K] } }[keyof LayoutLeafProps]
);

export type LayoutDocument = { version: 1; root: LayoutNode };
export type LayoutActions = ReadonlyMap<string, () => void>;
