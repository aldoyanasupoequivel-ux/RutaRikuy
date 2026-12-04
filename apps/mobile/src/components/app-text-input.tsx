import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';

type AppTextInputProps = TextInputProps & {
  label: string;
  hint?: string;
};

export function AppTextInput({ label, hint, style, ...rest }: AppTextInputProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.offline} style={[styles.input, style]} {...rest} />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.small,
  },
  input: {
    minHeight: 50,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    color: colors.text,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.body,
  },
  hint: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    lineHeight: 17,
  },
});
