import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { planNotifications } from '@/domain/notifications';
import {
  getNotificationStatus,
  onNotificationTap,
  replaceScheduledNotifications,
  requestNotificationPermission,
  type NotificationStatus,
} from '@/lib/notifications';

import { useCollaborations } from './collaborations';
import { useEvents } from './events';

type Value = { status: NotificationStatus | null; request: () => Promise<void> };

const NotificationsContext = createContext<Value | null>(null);

/**
 * Garde les notifications locales en phase avec les rappels : à l'ouverture de l'app,
 * au retour au premier plan et à chaque modification des collaborations.
 */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { collabs, loading } = useCollaborations();
  const { events, loading: eventsLoading } = useEvents();
  const [status, setStatus] = useState<NotificationStatus | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    getNotificationStatus().then(setStatus, () => setStatus('unsupported'));
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setTick((t) => t + 1);
    });
    // Toucher une notification ouvre la collaboration concernée, sinon l'agenda.
    const offTap = onNotificationTap((id) =>
      id ? router.push({ pathname: '/collaborations/[id]', params: { id } }) : router.navigate('/agenda'),
    );
    return () => {
      sub.remove();
      offTap();
    };
  }, []);

  useEffect(() => {
    if (status !== 'granted' || loading || eventsLoading) return;
    // Petite attente : plusieurs instantanés Firestore arrivent souvent à la suite.
    const t = setTimeout(() => {
      replaceScheduledNotifications(planNotifications(collabs, new Date(), events)).catch((e) =>
        console.warn('[collabplan] notifications', e),
      );
    }, 800);
    return () => clearTimeout(t);
  }, [collabs, events, loading, eventsLoading, status, tick]);

  const request = useCallback(async () => {
    setStatus(await requestNotificationPermission());
  }, []);

  return <NotificationsContext.Provider value={{ status, request }}>{children}</NotificationsContext.Provider>;
}

export function useNotifications(): Value {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications doit être utilisé dans NotificationsProvider');
  return ctx;
}
