/**
 * Colours for light and dark mode: panda ink + lion amber, as in the approved prototype.
 */
import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#15171A',
    textSecondary: '#6A7078',
    background: '#FFFFFF',
    backgroundElement: '#F1F3F5',
    backgroundSelected: '#E3E6EA',
    segOn: '#FFFFFF',
    line: '#E7E9EC',
    accent: '#D46A1F',
    accentText: '#FFFFFF',
    accentSoft: '#FCEADB',
    expense: '#CC3F37',
    income: '#1C8756',
    warn: '#B97A00',
    ink: '#17191C',
    inkText: '#FFFFFF',
    inkMuted: '#A3A8B0',
    inkExpense: '#FF8D84',
    inkIncome: '#6FD9A4',
    inkTrack: '#33363B',
  },
  dark: {
    text: '#F1F2F4',
    textSecondary: '#9AA0A8',
    background: '#111214',
    backgroundElement: '#1B1D20',
    backgroundSelected: '#2A2D31',
    segOn: '#34373C',
    line: '#24272B',
    accent: '#F08A3E',
    accentText: '#1A0F06',
    accentSoft: '#3A2414',
    expense: '#F0675E',
    income: '#45C487',
    warn: '#E3A92B',
    ink: '#24272C',
    inkText: '#FFFFFF',
    inkMuted: '#A3A8B0',
    inkExpense: '#FF8D84',
    inkIncome: '#6FD9A4',
    inkTrack: '#3C4046',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type Palette = Record<ThemeColor, string>;

export const TYPE_COLOR = { pay: '#1677FF', bank: '#2E8B57', credit: '#7A5AF8', cash: '#C68400' } as const;

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', serif: 'ui-serif', rounded: 'ui-rounded', mono: 'ui-monospace' },
  default: { sans: 'normal', serif: 'serif', rounded: 'normal', mono: 'monospace' },
  web: { sans: 'var(--font-display)', serif: 'var(--font-serif)', rounded: 'var(--font-rounded)', mono: 'var(--font-mono)' },
});

export const Spacing = { half: 2, one: 4, two: 8, three: 16, four: 24, five: 32, six: 64 } as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
