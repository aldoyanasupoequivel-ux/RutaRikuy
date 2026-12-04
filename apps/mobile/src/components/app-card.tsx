import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { cardShadow, colors, radii, spacing } from '@/constants/theme';

type AppCardProps = ViewProps & {
  style?: StyleProp<ViewStyle>;
};

export function AppCard({ children, style, ...rest }: AppCardProps) {
  return (
    <View style={[styles.card, style]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...cardShadow,
  },
});
