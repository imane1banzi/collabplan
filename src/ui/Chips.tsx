import { Pressable, View } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

import { Text } from './Text';

/** Choix unique sous forme de puces (`.chip-btn` de la maquette) : filtres, objectif, catégorie. */
export function Chips<K extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
  label?: string;
}) {
  const { colors } = useAppTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(o.key)}
            style={({ pressed }) => ({
              borderWidth: 1,
              borderColor: on ? colors.ink : colors.lineStrong,
              backgroundColor: on ? colors.ink : pressed ? colors.tint : colors.surface,
              borderRadius: 999,
              paddingHorizontal: 14,
              paddingVertical: 7,
            })}>
            <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 14, color: on ? colors.paper : colors.muted }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
