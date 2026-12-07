import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { CollaborationsProvider } from '@/data/collaborations';
import { EventsProvider } from '@/data/events';
import { NotificationsProvider } from '@/data/notifications';
import { Button } from '@/ui/Button';
import { OfflineBanner } from '@/ui/OfflineBanner';
import { Panel, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

export const unstable_settings = { anchor: '(tabs)' };

export default function AppLayout() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <CollaborationsProvider uid={user.uid}>
      <EventsProvider uid={user.uid}>
        <NotificationsProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            {/* Formulaires en modale : collaboration (création ou modification), publication, événement. */}
            <Stack.Screen name="nouvelle" options={{ presentation: 'modal' }} />
            <Stack.Screen name="publication" options={{ presentation: 'modal' }} />
            <Stack.Screen name="evenement" options={{ presentation: 'modal' }} />
          </Stack>
          <OfflineBanner uid={user.uid} />
        </NotificationsProvider>
      </EventsProvider>
    </CollaborationsProvider>
  );
}

/** Écran de secours si un écran plante : l'app ne se ferme pas et propose de réessayer. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <Screen maxWidth={520}>
      <Panel>
        <Text variant="h2">Oups, cet écran a rencontré un problème</Text>
        <Text tone="muted">Tes données ne sont pas perdues. Réessaie ; si le problème revient, ferme et rouvre l’app.</Text>
        <View style={{ flexDirection: 'row' }}>
          <Button label="Réessayer" onPress={retry} />
        </View>
      </Panel>
    </Screen>
  );
}
