import { View } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';

import { Text } from './Text';

/** Barre « reçu / budget » (`.paybar` de la maquette), en vert. */
export function PayBar({ percent }: { percent: number }) {
  const { colors } = useAppTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={`${percent} % reçu`}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={{ height: 10, borderRadius: 5, backgroundColor: colors.tint, overflow: 'hidden' }}>
      <View style={{ width: `${percent}%`, height: '100%', borderRadius: 5, backgroundColor: colors.ok }} />
    </View>
  );
}

/** Chiffre clé avec son libellé (`.money` / `.stat` de la maquette). */
export function MoneyFigure({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'bad' }) {
  return (
    <View style={{ flex: 1, minWidth: 110, gap: 2 }}>
      <Text variant="small" tone="muted">
        {label}
      </Text>
      <Text variant="figure" tone={tone ?? 'ink'} adjustsFontSizeToFit numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}
