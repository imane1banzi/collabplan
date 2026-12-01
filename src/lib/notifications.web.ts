/** Web : pas de notifications locales (expo-notifications ne prend en charge qu'iOS et Android). */
import type { PlannedNotification } from '@/domain/notifications';

export type NotificationStatus = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export async function getNotificationStatus(): Promise<NotificationStatus> {
  return 'unsupported';
}

export async function requestNotificationPermission(): Promise<NotificationStatus> {
  return 'unsupported';
}

export async function replaceScheduledNotifications(_plan: PlannedNotification[]): Promise<void> {}

export function onNotificationTap(_cb: (collabId: string | null) => void): () => void {
  return () => {};
}
