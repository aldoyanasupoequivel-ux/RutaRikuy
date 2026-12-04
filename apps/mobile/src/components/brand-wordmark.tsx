import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';

import { colors, fontFamilies } from '@/constants/theme';

type BrandWordmarkProps = {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<TextStyle>;
};

const sizes = {
  sm: 20,
  md: 30,
  lg: 42,
} as const;

export function BrandWordmark({ variant = 'dark', size = 'md', style }: BrandWordmarkProps) {
  const baseColor = variant === 'light' ? colors.white : colors.navy;

  return (
    <Text
      accessibilityLabel="RutaRikuy"
      accessibilityRole="header"
      style={[styles.wordmark, { color: baseColor, fontSize: sizes[size] }, style]}
    >
      Ruta
      <Text style={styles.accent}>Rikuy</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  wordmark: {
    fontFamily: fontFamilies.extraBold,
    letterSpacing: -0.8,
  },
  accent: {
    color: colors.orange,
  },
});
