import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { effectiveSeconds } from '@/domain/collaboration';
import { formatDay } from '@/domain/dates';
import { formatDuration, formatTime } from '@/domain/format';
import { TYPE_LABELS, type Publication } from '@/domain/types';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

import { Button } from './Button';
import { TypeBadge } from './Pill';
import { Text } from './Text';

/** Ligne de publication (`itemRow` de la maquette). */
export function PublicationRow({
  pub,
  brand,
  color,
  caption,
  showDate,
  first,
  onToggle,
  onOpenBrand,
  narrow: forceNarrow,
  onEdit,
}: {
  pub: Publication;
  brand: string;
  color: string;
  caption: string;
  showDate?: boolean;
  first?: boolean;
  onToggle: (done: boolean) => void;
  /** Affiche le nom de la marque en lien (listes multi-marques : Aujourd'hui, Agenda). */
  onOpenBrand?: () => void;
  /** Bouton « Copier la légende » sous le texte, même sur grand écran (colonne étroite). */
  narrow?: boolean;
  /** Ouvre la modification de la publication (date, heure, type, idée…). */
  onEdit?: () => void;
}) {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const narrow = forceNarrow || width < 560;
  const label = TYPE_LABELS[pub.type];

  const copy = (
    <View style={{ flexDirection: narrow ? 'row' : 'column', gap: 6, alignItems: narrow ? 'center' : 'stretch' }}>
      <CopyButton text={caption} label="Copier la légende" doneLabel="Légende copiée" />
      {onEdit ? (
        <Button
          variant="quiet"
          label="Modifier"
          onPress={onEdit}
          style={{ minHeight: 36, paddingHorizontal: 12 }}
        />
      ) : null}
    </View>
  );

  return (
    <View
      style={{
        flexDirection: 'row',
        gap: 12,
        paddingVertical: 14,
        paddingTop: first ? 2 : 14,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.line,
      }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: pub.done }}
        accessibilityLabel={`Marquer ${label} ${brand} comme publié`}
        onPress={() => onToggle(!pub.done)}
        hitSlop={10}
        style={{
          width: 22,
          height: 22,
          marginTop: 1,
          borderRadius: 5,
          borderWidth: 1.5,
          borderColor: pub.done ? colors.accent : colors.lineStrong,
          backgroundColor: pub.done ? colors.accent : colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {pub.done ? (
          <Svg width={14} height={14} viewBox="0 0 24 24">
            <Path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke={colors.accentInk} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        ) : null}
      </Pressable>

      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 4 }}>
          <TypeBadge label={label} color={color} />
          <Text variant="small" style={{ fontFamily: fonts.bodySemiBold, fontVariant: ['tabular-nums'] }}>
            {showDate ? `${formatDay(pub.scheduledDate)}, ` : ''}
            {formatTime(pub.scheduledTime)}
          </Text>
          {pub.type === 'story' && pub.plannedSeconds ? (
            <Text variant="small" tone="muted">
              {formatDuration(effectiveSeconds(pub))}
            </Text>
          ) : null}
          {onOpenBrand ? (
            <Text
              variant="small"
              accessibilityRole="link"
              onPress={onOpenBrand}
              style={{ fontFamily: fonts.bodySemiBold, textDecorationLine: 'underline' }}>
              {brand}
            </Text>
          ) : null}
          <Text variant="small" tone="muted">
            {pub.phase}
          </Text>
        </View>
        <Text
          style={
            pub.done
              ? { color: colors.muted, textDecorationLine: 'line-through', textDecorationColor: colors.lineStrong }
              : undefined
          }>
          {pub.idea}
        </Text>
        {narrow ? <View style={{ alignSelf: 'flex-start', marginTop: 4 }}>{copy}</View> : null}
      </View>
      {narrow ? null : copy}
    </View>
  );
}

/** Bouton qui copie un texte et le confirme pendant 2 secondes. */
export function CopyButton({ text, label, doneLabel }: { text: string; label: string; doneLabel: string }) {
  const [copied, setCopied] = useState<boolean | 'error'>(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <Button
      variant="quiet"
      label={copied === 'error' ? 'Copie impossible' : copied ? doneLabel : label}
      onPress={() =>
        Clipboard.setStringAsync(text).then(
          () => setCopied(true),
          () => setCopied('error'),
        )
      }
      style={{ minHeight: 36, paddingHorizontal: 12 }}
    />
  );
}
