import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

import { Text } from './Text';

const toText = (v: number | null) => (v == null ? '' : String(v));
const parse = (s: string, max: number) => {
  const digits = s.replace(/\D/g, '');
  return digits ? Math.min(max, parseInt(digits, 10)) : null;
};

/**
 * Champ entier enregistré à la sortie du champ (pas à chaque touche).
 * Vide → `null`. Se remet à jour si la valeur change ailleurs (autre appareil).
 */
export function NumberField({
  label,
  value,
  onSave,
  width,
  max = Number.MAX_SAFE_INTEGER,
  showLabel = true,
}: {
  label: string;
  value: number | null;
  onSave: (v: number | null) => void;
  width?: number;
  max?: number;
  showLabel?: boolean;
}) {
  const { colors } = useAppTheme();
  const [text, setText] = useState(toText(value));
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (parse(text, max) !== value) setText(toText(value));
  }
  const save = () => {
    const v = parse(text, max);
    setText(toText(v));
    if (v !== value) onSave(v);
  };

  return (
    <View style={{ gap: 6, width }}>
      {showLabel ? <Text variant="label">{label}</Text> : null}
      <TextInput
        accessibilityLabel={label}
        value={text}
        onChangeText={(v) => setText(v.replace(/[^\d ]/g, ''))}
        onBlur={save}
        onSubmitEditing={save}
        keyboardType="number-pad"
        returnKeyType="done"
        placeholderTextColor={colors.muted}
        style={{
          minHeight: 42,
          borderWidth: 1,
          borderRadius: radius.md,
          borderColor: colors.lineStrong,
          backgroundColor: colors.surface,
          color: colors.ink,
          paddingHorizontal: 10,
          fontFamily: fonts.body,
          fontSize: 15,
          textAlign: 'right',
          fontVariant: ['tabular-nums'],
        }}
      />
    </View>
  );
}
