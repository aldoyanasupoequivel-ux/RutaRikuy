import { Platform } from 'react-native';

export const colors = {
  background: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceMuted: '#EDF2F8',
  navy: '#102B4E',
  navyDeep: '#0A1D35',
  navySoft: '#E6EDF6',
  orange: '#F58220',
  orangeSoft: '#FFF0E2',
  orangeDark: '#9A4A09',
  white: '#FFFFFF',
  text: '#102B4E',
  textMuted: '#56677C',
  border: '#D7E1EC',
  success: '#157347',
  danger: '#B42318',
  offline: '#6B7A8D',
  overlay: 'rgba(10, 29, 53, 0.62)',
} as const;

export const fontFamilies = {
  regular: 'Nunito_400Regular',
  medium: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extraBold: 'Nunito_800ExtraBold',
} as const;

export const fontSizes = {
  display: 38,
  h1: 28,
  h2: 22,
  h3: 18,
  body: 16,
  small: 14,
  caption: 12,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radii = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const cardShadow = Platform.select({
  android: {
    elevation: 3,
  },
  default: {
    shadowColor: colors.navy,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
  },
});
