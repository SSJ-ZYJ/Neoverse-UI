import { localized } from '../content/locale';

export const layoutItems = [
  localized('Overview', '项目概览'),
  localized('Activity', '近期活动'),
  localized('Settings', '项目设置'),
] as const;
export const layoutColumns = { base: 1, md: 2, xl: 3 } as const;
export const layoutSpacing = { base: 3, md: 6 } as const;
export const layoutDirection = { base: 'column', md: 'row' } as const;

export const queryColumns = { base: 1, md: 2, lg: 3 } as const;
export const unrelatedQueryScope = {
  inlineSize: 'min(100%, 19rem)',
  containerType: 'inline-size',
  containerName: 'preview-only',
} as const;
export const queryScopes = [
  { id: 'wide', inlineSize: 'min(100%, 60rem)', nested: true },
  { id: 'narrow', inlineSize: 'min(100%, 19rem)', nested: false },
] as const;
