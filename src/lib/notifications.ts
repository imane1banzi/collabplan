/** Notifications locales (iOS, Android). Voir notifications.web.ts pour le web. */
import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';

import type { PlannedNotification } from '@/domain/notifications';

export type NotificationStatus = 'granted' | 'denied' | 'undetermined' | 'unsupported';

const CHANNEL = 'rappels';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Rappels',
    importance: AndroidImportance.HIGH,
  });
}

function toStatus(p: Notifications.NotificationPermissionsStatus): NotificationStatus {
  if (p.granted || p.ios?.status === IosAuthorizationStatus.PROVISIONAL) return 'granted';
  return p.status === 'denied' ? 'denied' : 'undetermined';
}

export async function getNotificationStatus(): Promise<NotificationStatus> {
  return toStatus(await Notifications.getPermissionsAsync());
}

export async function requestNotificationPermission(): Promise<NotificationStatus> {
  // Android 13 : la demande n'apparaît qu'une fois un canal créé.
  await ensureChannel();
  return toStatus(await Notifications.requestPermissionsAsync());
}

/** Remplace toutes les notifications programmées par le plan donné. */
export async function replaceScheduledNotifications(plan: PlannedNotification[]): Promise<void> {
  await ensureChannel();
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const n of plan) {
    await Notifications.scheduleNotificationAsync({
      content: { title: n.title, body: n.body, data: { collabId: n.collabId ?? null } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: CHANNEL },
    });
  }
}

/** Appelle `cb` quand on touche une notification, avec sa collaboration (ou `null`). */
export function onNotificationTap(cb: (collabId: string | null) => void): () => void {
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const id = r.notification.request.content.data?.collabId;
    cb(typeof id === 'string' ? id : null);
  });
  return () => sub.remove();
}
