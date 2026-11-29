import { cssVariables } from '@neoverse-ui/tokens';
import { type LocalizedText, localizedTerm } from '../../content/playground-content';

interface PrimitiveColorItem {
  step: string;
  variable: string;
  hex: string;
  ink: 'dark' | 'light' | 'auto';
}

interface PrimitiveColorGroup {
  label: LocalizedText;
  pattern: string;
  items: PrimitiveColorItem[];
}

const color = cssVariables.color;

const primitiveHexMap = {
  neutral: {
    50: '#F4F9FC',
    100: '#EAF3F8',
    200: '#D8E7EF',
    300: '#BFD4DF',
    400: '#9AAEBB',
    500: '#6C7F90',
    600: '#536A7B',
    700: '#405467',
    800: '#263B50',
    900: '#0F172A',
    950: '#050B14',
  },
  blue: {
    50: '#F0F9FF',
    100: '#E0F2FE',
    200: '#BAE6FD',
    300: '#7DD3FC',
    400: '#38BDF8',
    500: '#0EA5E9',
    600: '#0284C7',
    700: '#0369A1',
    800: '#075985',
    900: '#0C4A6E',
    950: '#082F49',
  },
  cyan: {
    50: '#ECFEFF',
    100: '#CFFAFE',
    200: '#A5F3FC',
    300: '#67E8F9',
    400: '#22D3EE',
    500: '#06B6D4',
    600: '#0891B2',
    700: '#0E7490',
    800: '#155E75',
    900: '#164E63',
    950: '#083344',
  },
  mint: {
    50: '#ECFDF5',
    100: '#D1FAE5',
    200: '#A7F3D0',
    300: '#6EE7B7',
    400: '#3DD6A6',
    500: '#34C99A',
    600: '#20AB84',
    700: '#087F66',
    800: '#06654F',
    900: '#064E3B',
    950: '#022C22',
  },
  violet: {
    50: '#F5F3FF',
    100: '#EBE6FF',
    200: '#D7CEFF',
    300: '#B7A6FF',
    400: '#9987F5',
    500: '#7C6EE6',
    600: '#6959D6',
    700: '#5B4CC4',
    800: '#463A9E',
    900: '#342B78',
    950: '#1D1647',
  },
  red: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    200: '#FECACA',
    300: '#FCA5A5',
    400: '#F87171',
    500: '#EF4444',
    600: '#DC2626',
    700: '#B91C1C',
    800: '#991B1B',
    900: '#7F1D1D',
    950: '#450A0A',
  },
  amber: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    200: '#FDE68A',
    300: '#FCD34D',
    400: '#FBBF24',
    500: '#F59E0B',
    600: '#D97706',
    700: '#B45309',
    800: '#92400E',
    900: '#78350F',
    950: '#451A03',
  },
  green: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    200: '#BBF7D0',
    300: '#86EFAC',
    400: '#4ADE80',
    500: '#22C55E',
    600: '#16A34A',
    700: '#15803D',
    800: '#166534',
    900: '#14532D',
    950: '#052E16',
  },
} as const;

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

function shadeInk(family: keyof typeof primitiveHexMap, step: string): 'dark' | 'light' {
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
      hex: primitiveHexMap[id][step as unknown as keyof (typeof primitiveHexMap)[typeof id]],
      ink: shadeInk(id, step),
    })),
  })),
  {
    label: localizedTerm('Utility', '通用色'),
    pattern: '--neoverse-color-*',
    items: [
      { step: 'white', variable: color.primitive.white, hex: '#FFFFFF', ink: 'dark' },
      { step: 'black', variable: color.primitive.black, hex: '#000000', ink: 'light' },
      {
        step: 'transparent',
        variable: color.primitive.transparent,
        hex: 'transparent',
        ink: 'auto',
      },
    ],
  },
];
