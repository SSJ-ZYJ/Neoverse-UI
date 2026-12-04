import { cssVariables } from '@neoverse-ui/tokens';
import { type LocalizedText, localizedTerm } from '../../content/playground-content';

interface PrimitiveColorItem {
  step: string;
  variable: string;
  ink: 'dark' | 'light' | 'auto';
}

interface PrimitiveColorGroup {
  label: LocalizedText;
  pattern: string;
  items: PrimitiveColorItem[];
}

const color = cssVariables.color;

const primitiveColorFamilies = [
  { id: 'neutral', label: localizedTerm('Neutral', '中性灰') },
  { id: 'blue', label: localizedTerm('Blue', '极光蓝') },
  { id: 'cyan', label: localizedTerm('Cyan', '冰青色') },
  { id: 'mint', label: localizedTerm('Mint', '薄荷绿') },
  { id: 'violet', label: localizedTerm('Violet', '极光紫') },
  { id: 'red', label: localizedTerm('Red', '警示红') },
  { id: 'amber', label: localizedTerm('Amber', '琥珀黄') },
  { id: 'green', label: localizedTerm('Green', '自然绿') },
] as const;

function shadeInk(
  family: (typeof primitiveColorFamilies)[number]['id'],
  step: string,
): 'dark' | 'light' {
  const numeric = Number(step);
  if (family === 'amber') return numeric >= 600 ? 'light' : 'dark';
  if (family === 'cyan' || family === 'mint' || family === 'green') {
    return numeric >= 600 ? 'light' : 'dark';
  }
  return numeric >= 500 ? 'light' : 'dark';
}

export const primitiveColorGroups: PrimitiveColorGroup[] = [
  ...primitiveColorFamilies.map(({ id, label }) => ({
    label,
    pattern: `--neoverse-color-${id}-*`,
    items: Object.entries(color.primitive[id]).map(([step, variable]) => ({
      step,
      variable,
      ink: shadeInk(id, step),
    })),
  })),
  {
    label: localizedTerm('Utility', '通用色'),
    pattern: '--neoverse-color-*',
    items: [
      { step: 'white', variable: color.primitive.white, ink: 'dark' },
      { step: 'black', variable: color.primitive.black, ink: 'light' },
      { step: 'transparent', variable: color.primitive.transparent, ink: 'auto' },
    ],
  },
];
