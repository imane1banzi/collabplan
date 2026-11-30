import { Text as RNText, type TextProps } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

type Variant = 'h1' | 'h2' | 'h3' | 'body' | 'label' | 'small' | 'figure';
type Tone = 'ink' | 'muted' | 'accent' | 'ok' | 'warn' | 'bad';

const variants = {
  h1: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, letterSpacing: -0.45 },
  h2: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24, letterSpacing: -0.27 },
  h3: { fontFamily: fonts.display, fontSize: 16, lineHeight: 22, letterSpacing: -0.24 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  figure: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, fontVariant: ['tabular-nums' as const] },
} as const;

export function Text({
  variant = 'body',
  tone = 'ink',
  style,
  ...rest
}: TextProps & { variant?: Variant; tone?: Tone }) {
  const { colors } = useAppTheme();
  return <RNText {...rest} style={[variants[variant], { color: colors[tone] }, style]} />;
}
