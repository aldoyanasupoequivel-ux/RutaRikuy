import { StyleSheet, Text, View } from 'react-native';

import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';

type StatusTone = 'active' | 'pending' | 'offline';

type StatusPillProps = {
  label: string;
  tone?: StatusTone;
};

const toneStyles = {
  active: {
    backgroundColor: colors.orangeSoft,
    color: colors.orangeDark,
    dot: colors.orange,
  },
  pending: {
    backgroundColor: colors.navySoft,
    color: colors.navy,
    dot: colors.navy,
  },
  offline: {
    backgroundColor: colors.surfaceMuted,
    color: colors.offline,
    dot: colors.offline,
  },
} as const;

export function StatusPill({ label, tone = 'pending' }: StatusPillProps) {
  const toneStyle = toneStyles[tone];

  return (
    <View style={[styles.pill, { backgroundColor: toneStyle.backgroundColor }]}>
      <View style={[styles.dot, { backgroundColor: toneStyle.dot }]} />
      <Text style={[styles.label, { color: toneStyle.color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.caption,
    letterSpacing: 0.3,
  },
});
