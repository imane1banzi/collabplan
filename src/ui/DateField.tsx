import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { addMonths, formatDay, formatLong, formatMonth, monthGrid, todayISO, WEEKDAYS_SHORT } from '@/domain/dates';
import type { ISODate } from '@/domain/types';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

import { Button } from './Button';
import { Text } from './Text';

/** Champ date : affiche `lun. 30 nov.` et ouvre un calendrier (lundi en premier). */
export function DateField({
  label,
  value,
  onChange,
  clearable,
}: {
  label: string;
  value: ISODate | null;
  onChange: (v: ISODate | null) => void;
  clearable?: boolean;
}) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);

  return (
    <View style={{ gap: 6 }}>
      <Text variant="label">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} : ${value ? formatLong(value) : 'aucune'}. Modifier`}
        onPress={() => setOpen(true)}
        style={[styles.input, { borderColor: colors.lineStrong, backgroundColor: colors.surface }]}>
        <Text style={{ color: value ? colors.ink : colors.muted }}>{value ? formatDay(value) : 'Choisir une date'}</Text>
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Path d="M3 10h18M8 3v4M16 3v4M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" fill="none" stroke={colors.muted} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      </Pressable>
      {open ? (
        <CalendarModal
          title={label}
          value={value}
          clearable={clearable}
          onClose={() => setOpen(false)}
          onPick={(d) => {
            onChange(d);
            setOpen(false);
          }}
        />
      ) : null}
    </View>
  );
}

function CalendarModal({
  title,
  value,
  clearable,
  onClose,
  onPick,
}: {
  title: string;
  value: ISODate | null;
  clearable?: boolean;
  onClose: () => void;
  onPick: (d: ISODate | null) => void;
}) {
  const { colors } = useAppTheme();
  const today = todayISO();
  const [month, setMonth] = useState((value ?? today).slice(0, 7));
  const cells = monthGrid(month);
  const weeks: (ISODate | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: 'rgba(0,0,0,0.4)' }]} onPress={onClose} accessibilityLabel="Fermer">
        <Pressable style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.line }]} onPress={() => {}}>
          <Text variant="label" tone="muted">
            {title}
          </Text>
          <View style={styles.monthBar}>
            <Text variant="h2">{formatMonth(month)}</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <NavButton dir={-1} onPress={() => setMonth(addMonths(month, -1))} />
              <NavButton dir={1} onPress={() => setMonth(addMonths(month, 1))} />
            </View>
          </View>
          <View style={styles.row}>
            {WEEKDAYS_SHORT.map((d) => (
              <Text key={d} variant="small" tone="muted" style={styles.dow}>
                {d}
              </Text>
            ))}
          </View>
          {weeks.map((w, i) => (
            <View key={i} style={styles.row}>
              {w.map((d, j) => {
                if (!d) return <View key={j} style={styles.cell} />;
                const sel = d === value;
                const isToday = d === today;
                return (
                  <Pressable
                    key={d}
                    accessibilityRole="button"
                    accessibilityLabel={formatLong(d)}
                    accessibilityState={{ selected: sel }}
                    onPress={() => onPick(d)}
                    style={({ pressed }) => [
                      styles.cell,
                      styles.day,
                      sel && { backgroundColor: colors.accent },
                      !sel && pressed && { backgroundColor: colors.tint },
                      isToday && !sel && { borderWidth: 1.5, borderColor: colors.accent },
                    ]}>
                    <Text style={{ fontFamily: sel ? fonts.bodyBold : fonts.body, color: sel ? colors.accentInk : colors.ink }}>
                      {Number(d.slice(8))}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            {clearable && value ? <Button label="Effacer" variant="quiet" onPress={() => onPick(null)} /> : null}
            <Button label="Aujourd'hui" variant="quiet" onPress={() => onPick(today)} />
            <Button label="Fermer" variant="quiet" onPress={onClose} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function NavButton({ dir, onPress }: { dir: -1 | 1; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Mois précédent' : 'Mois suivant'}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.nav, { borderColor: colors.lineStrong, backgroundColor: pressed ? colors.tint : colors.surface }]}>
      <Svg width={18} height={18} viewBox="0 0 24 24">
        <Path d={dir < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} fill="none" stroke={colors.ink} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  sheet: { width: '100%', maxWidth: 360, borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  monthBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  nav: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row' },
  dow: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, aspectRatio: 1, margin: 2 },
  day: { alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
});
