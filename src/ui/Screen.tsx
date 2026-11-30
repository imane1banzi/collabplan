import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/theme/ThemeProvider';

/** Fond « paper », marges de 16 px, largeur max 1080 comme la maquette, défilement vertical. */
export function Screen({ children, maxWidth = 1080 }: { children: ReactNode; maxWidth?: number }) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.paper }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={[styles.inner, { maxWidth }]}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Carte blanche bordée (`.panel` de la maquette). */
export function Panel({ children }: { children: ReactNode }) {
  const { colors } = useAppTheme();
  return <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.line }]}>{children}</View>;
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 40 },
  inner: { width: '100%', alignSelf: 'center', gap: 24 },
  panel: { borderWidth: 1, borderRadius: 16, padding: 20, gap: 14 },
});
