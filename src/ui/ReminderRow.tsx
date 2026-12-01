import { Pressable, View } from 'react-native';

import { formatTime } from '@/domain/format';
import type { Reminder } from '@/domain/reminders';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

import { Text } from './Text';

/**
 * Ligne de rappel (`.rem` de la maquette) : heure, point de couleur de la marque, texte.
 * Un événement libre sans marque prend la couleur d'accent ; sans heure, il affiche « Journée ».
 */
export function ReminderRow({ r, onPress }: { r: Reminder; onPress?: () => void }) {
  const { colors } = useAppTheme();
  const strong = r.kind === 'late' || r.kind === 'pay' || r.kind === 'event';
  const dot = r.colorIndex >= 0 ? colors.brands[r.colorIndex % colors.brands.length] : colors.accent;
  const content = (
    <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 6 }}>
      <Text variant="small" tone="muted" style={{ width: 56, fontFamily: fonts.bodySemiBold, fontVariant: ['tabular-nums'] }}>
        {r.time ? formatTime(r.time) : 'Journée'}
      </Text>
      <View style={{ flex: 1, flexDirection: 'row', gap: 8, minWidth: 0 }}>
        <View
          style={{
            width: 8,
            height: 8,
            borderRadius: r.kind === 'event' ? 2 : 4,
            marginTop: 6,
            backgroundColor: dot,
          }}
        />
        <Text
          variant="small"
          tone={r.kind === 'late' ? 'bad' : 'ink'}
          style={[{ flex: 1, fontSize: 14 }, strong && { fontFamily: fonts.bodySemiBold }]}>
          {r.text}
        </Text>
      </View>
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable accessibilityRole="button" accessibilityHint="Modifier" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      {content}
    </Pressable>
  );
}
