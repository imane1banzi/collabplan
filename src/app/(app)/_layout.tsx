import { Stack } from 'expo-router';

import { useAuth } from '@/auth/AuthProvider';
import { CollaborationsProvider } from '@/data/collaborations';
import { EventsProvider } from '@/data/events';
import { NotificationsProvider } from '@/data/notifications';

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
        </NotificationsProvider>
      </EventsProvider>
    </CollaborationsProvider>
  );
}
