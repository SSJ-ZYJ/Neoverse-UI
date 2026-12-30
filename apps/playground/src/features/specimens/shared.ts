import { materialCatalog } from '@neoverse-ui/tokens';
import { localized, tokenCopy } from '../../content/playground-content';

/** Field names shared by every editable specimen, so the Inspector reads consistently. */
export const variantLabel = localized('Variant', '变体');
export const sizeLabel = localized('Size', '尺寸');
export const shapeLabel = localized('Shape', '形状');
export const surfaceLabel = localized('Surface', '表面');

export const disabled = { kind: 'boolean', label: localized('Disabled', '禁用') } as const;
export const loading = { kind: 'boolean', label: localized('Loading', '加载中') } as const;

export const buttonVariantOptions = [
  { value: 'primary', label: localized('Primary', '主要') },
  { value: 'secondary', label: localized('Secondary', '次要') },
  { value: 'ghost', label: localized('Ghost', '无填充') },
  { value: 'danger', label: localized('Danger', '危险') },
  { value: 'success', label: localized('Success', '成功') },
  { value: 'warning', label: localized('Warning', '警告') },
  { value: 'accent', label: localized('Accent', '强调') },
] as const;

export const sizeOptions = [
  { value: 'sm', label: localized('Small', '小') },
  { value: 'md', label: localized('Medium', '中') },
  { value: 'lg', label: localized('Large', '大') },
] as const;

export const radius = {
  kind: 'select',
  label: localized('Radius', '圆角'),
  options: [
    { value: 'none', label: localized('Square', '直角') },
    { value: 'xs', label: localized('Extra small', '特小') },
    ...sizeOptions,
    { value: 'xl', label: localized('Extra large', '特大') },
    { value: '2xl', label: localized('2XL', '超大') },
    { value: 'pill', label: localized('Pill', '胶囊形') },
  ],
} as const;

export const surfaceScaleOptions = [sizeOptions[1], sizeOptions[2]] as const;

export const shapeOptions = [
  { value: 'pill', label: localized('Pill', '胶囊') },
  { value: 'rounded', label: localized('Rounded', '圆角矩形') },
] as const;

export const statusVariantOptions = [
  { value: 'neutral', label: localized('Neutral', '中性') },
  { value: 'info', label: localized('Info', '信息') },
  { value: 'success', label: localized('Success', '成功') },
  { value: 'warning', label: localized('Warning', '警告') },
  { value: 'danger', label: localized('Danger', '危险') },
] as const;

export const validationOptions = [
  { value: 'none', label: localized('None', '无') },
  { value: 'error', label: localized('Error', '错误') },
  { value: 'warning', label: localized('Warning', '警告') },
  { value: 'success', label: localized('Success', '成功') },
] as const;

const automaticSurfaceOption = { value: 'auto', label: localized('Automatic', '自动') } as const;

export const glassOptions = [
  automaticSurfaceOption,
  { value: 'none', label: localized('None', '无') },
  { value: 'frosted', label: materialCatalog.frosted.name },
  { value: 'glass-subtle', label: tokenCopy.glassVariants.subtle },
  { value: 'glass-elevated', label: tokenCopy.glassVariants.elevated },
  { value: 'glass-immersive', label: tokenCopy.glassVariants.immersive },
] as const;

/** Every public surface preset, in the order the material standards introduce them. */
export const surfaceOptions = [
  automaticSurfaceOption,
  { value: 'none', label: localized('None', '无') },
  { value: 'solid', label: localized('Solid', '不透明') },
  { value: 'subtle', label: localized('Subtle', '轻微') },
  { value: 'elevated', label: localized('Elevated', '抬升') },
  { value: 'inset', label: localized('Inset', '内嵌') },
  { value: 'frosted', label: materialCatalog.frosted.name },
  { value: 'glass-subtle', label: tokenCopy.glassVariants.subtle },
  { value: 'glass-elevated', label: tokenCopy.glassVariants.elevated },
  { value: 'glass-immersive', label: tokenCopy.glassVariants.immersive },
] as const;
