import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSyncStatus } from '@/data/sync';
import { useAppTheme } from '@/theme/ThemeProvider';

import { Text } from './Text';

/** Pastille en haut de l'écran quand l'app travaille hors ligne. Les modifications restent gardées et partent au retour du réseau. */
export function OfflineBanner({ uid }: { uid: string }) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const status = useSyncStatus(uid);
  if (status !== 'offline') return null;

  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={{ position: 'absolute', top: insets.top + 6, left: 16, right: 16, alignItems: 'center' }}>
      <View style={{ backgroundColor: colors.warnBg, borderColor: colors.warn, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 }}>
        <Text variant="small" tone="warn">
          Hors ligne : tes modifications seront envoyées au retour du réseau.
        </Text>
      </View>
    </View>
  );
}
