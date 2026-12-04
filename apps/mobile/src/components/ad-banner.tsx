import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';

export function AdBanner() {
  return (
    <View accessibilityLabel="Espacio publicitario de demostración" style={styles.container}>
      <View style={styles.iconBox}>
        <Ionicons color={colors.orange} name="megaphone-outline" size={22} />
      </View>
      <View style={styles.textBox}>
        <Text style={styles.label}>PUBLICIDAD · DEMO</Text>
        <Text style={styles.title}>Espacio reservado para tu marca</Text>
        <Text style={styles.description}>
          Este banner no bloquea el mapa ni el recorrido. La integración real de AdMob se puede
          añadir después.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    padding: spacing.lg,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.orangeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBox: {
    flex: 1,
    gap: 2,
  },
  label: {
    color: colors.orangeDark,
    fontFamily: fontFamilies.bold,
    fontSize: 9,
    letterSpacing: 1,
  },
  title: {
    color: colors.navy,
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.small,
  },
  description: {
    color: colors.textMuted,
    fontFamily: fontFamilies.regular,
    fontSize: fontSizes.caption,
    lineHeight: 17,
  },
});
