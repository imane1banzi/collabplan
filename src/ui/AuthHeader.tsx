import { View } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

import { Logo } from './icons';
import { Text } from './Text';

export function AuthHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 20, marginTop: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Logo accent={colors.accent} ink={colors.ink} />
        <Text style={{ fontFamily: fonts.displayHeavy, fontSize: 20, letterSpacing: -0.4 }}>CollabPlan</Text>
      </View>
      <View style={{ gap: 6 }}>
        <Text variant="h1" accessibilityRole="header">
          {title}
        </Text>
        <Text tone="muted">{subtitle}</Text>
      </View>
    </View>
  );
}

export function FormError({ message }: { message: string | null }) {
  const { colors } = useAppTheme();
  if (!message) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ backgroundColor: colors.badBg, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 }}>
      <Text tone="bad" variant="label">
        {message}
      </Text>
    </View>
  );
}
