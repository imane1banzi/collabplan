import { View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { initials } from '@/domain/profile';
import { mix } from '@/theme/color';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

import { Text } from './Text';

type Item = { done: boolean };

/**
 * Anneau de story segmenté (élément signature) : un trait par publication,
 * coloré à la couleur de la marque quand la publication est faite.
 */
export function StoryRing({ brand, items, color, size }: { brand: string; items: Item[]; color: string; size: number }) {
  const { colors } = useAppTheme();
  const n = Math.max(1, items.length);
  const cx = size / 2;
  const r = size / 2 - 2.5;
  const C = 2 * Math.PI * r;
  const gap = n > 1 ? Math.min(5, (C / n) * 0.3) : 0;
  const seg = C / n - gap;
  const list = items.length ? items : [{ done: false }];
  const inner = size - 14;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: 'absolute' }}>
        <G transform={`rotate(-90 ${cx} ${cx})`}>
          {list.map((it, i) => (
            <Circle
              key={i}
              cx={cx}
              cy={cx}
              r={r}
              fill="none"
              stroke={it.done ? color : colors.lineStrong}
              strokeWidth={3}
              strokeDasharray={`${seg} ${C - seg}`}
              strokeDashoffset={-(i * C) / n - gap / 2}
            />
          ))}
        </G>
      </Svg>
      <View
        style={{
          width: inner,
          height: inner,
          borderRadius: inner / 2,
          backgroundColor: mix(color, colors.surface, 0.16),
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Text style={{ fontFamily: fonts.displayHeavy, fontSize: Math.round(size * 0.27), color, letterSpacing: -0.4 }}>
          {initials(brand)}
        </Text>
      </View>
    </View>
  );
}

/** Barre segmentée : un segment par publication. */
export function SegmentBar({ items, color }: { items: Item[]; color: string }) {
  const { colors } = useAppTheme();
  const done = items.filter((i) => i.done).length;
  return (
    <View
      accessible
      accessibilityLabel={`${done} sur ${items.length} publiés`}
      style={{ flexDirection: 'row', gap: 3 }}>
      {items.map((it, i) => (
        <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: it.done ? color : colors.lineStrong }} />
      ))}
    </View>
  );
}
