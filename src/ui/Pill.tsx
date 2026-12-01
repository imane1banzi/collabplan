import { View } from 'react-native';

import { PAY_STATUS_LABELS, type PayStatus } from '@/domain/collaboration';
import { mix } from '@/theme/color';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

import { Text } from './Text';

type Tone = PayStatus | 'neutral';

/** Pastille de statut (`.pill` de la maquette). */
export function Pill({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const { colors } = useAppTheme();
  const map: Record<Tone, [string, string]> = {
    paid: [colors.okBg, colors.ok],
    partial: [colors.warnBg, colors.warn],
    late: [colors.badBg, colors.bad],
    unpaid: [colors.idleBg, colors.idle],
    neutral: [colors.idleBg, colors.idle],
  };
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2, alignSelf: 'flex-start' }}>
      <Text numberOfLines={1} style={{ color: fg, fontFamily: fonts.bodySemiBold, fontSize: 12.5, lineHeight: 18 }}>
        {label}
      </Text>
    </View>
  );
}

export function PayPill({ status }: { status: PayStatus }) {
  return <Pill label={PAY_STATUS_LABELS[status]} tone={status} />;
}

/** Type de contenu à la couleur de la marque (`.badge`). */
export function TypeBadge({ label, color }: { label: string; color: string }) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: mix(color, colors.surface, 0.14),
        borderRadius: 999,
        paddingLeft: 7,
        paddingRight: 9,
        paddingVertical: 2,
        alignSelf: 'flex-start',
      }}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ color, fontFamily: fonts.bodySemiBold, fontSize: 12.5, lineHeight: 18 }}>{label}</Text>
    </View>
  );
}
