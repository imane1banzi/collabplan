import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

import { Text } from './Text';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'quiet' | 'link';
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  style?: ViewStyle;
};

export function Button({ label, onPress, variant = 'primary', loading, disabled, icon, style }: Props) {
  const { colors } = useAppTheme();
  const inactive = disabled || loading;

  if (variant === 'link') {
    return (
      <Pressable onPress={onPress} disabled={inactive} accessibilityRole="button" hitSlop={8} style={style}>
        <Text variant="label" style={{ textDecorationLine: 'underline' }}>
          {label}
        </Text>
      </Pressable>
    );
  }

  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        primary
          ? { backgroundColor: colors.accent, borderColor: colors.accent }
          : { backgroundColor: pressed ? colors.tint : colors.surface, borderColor: colors.lineStrong },
        pressed && primary && { opacity: 0.88 },
        inactive && { opacity: 0.55 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={primary ? colors.accentInk : colors.ink} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text numberOfLines={1} style={{ fontFamily: fonts.bodyBold, color: primary ? colors.accentInk : colors.ink }}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
