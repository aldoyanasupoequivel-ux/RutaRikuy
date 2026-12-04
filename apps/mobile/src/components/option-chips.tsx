import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fontFamilies, fontSizes, radii, spacing } from '@/constants/theme';

export type ChipOption = {
  label: string;
  value: string;
  color?: string;
};

type OptionChipsProps = {
  options: ChipOption[];
  selectedValue: string | null;
  onSelect: (value: string) => void;
  includeAll?: boolean;
  allLabel?: string;
};

export function OptionChips({
  options,
  selectedValue,
  onSelect,
  includeAll = false,
  allLabel = 'Todas',
}: OptionChipsProps) {
  const allOptions: ChipOption[] = includeAll
    ? [{ label: allLabel, value: 'ALL' }, ...options]
    : options;

  return (
    <ScrollView
      horizontal
      contentContainerStyle={styles.content}
      showsHorizontalScrollIndicator={false}
    >
      {allOptions.map((option) => {
        const selected = selectedValue === option.value;

        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            key={option.value}
            onPress={() => onSelect(option.value)}
            style={[styles.chip, selected ? styles.chipSelected : styles.chipIdle]}
          >
            {option.color ? <View style={[styles.dot, { backgroundColor: option.color }]} /> : null}
            <Text style={[styles.label, selected ? styles.labelSelected : styles.labelIdle]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  chipIdle: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.orange,
    borderColor: colors.orange,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: {
    fontFamily: fontFamilies.bold,
    fontSize: fontSizes.small,
  },
  labelIdle: {
    color: colors.navy,
  },
  labelSelected: {
    color: colors.navy,
  },
});
