/** Choix des rappels à programmer en notifications locales (pur, testable sans Expo). */
import { addDays, parseISO, toISO } from './dates';
import { eventAlertAt, eventLabel } from './events';
import { formatTime } from './format';
import { reminders, type Reminder, type ReminderKind } from './reminders';
import type { AgendaEvent, CollabWithItems } from './types';

/** iOS garde au plus 64 notifications programmées : on reste en dessous. */
export const MAX_SCHEDULED = 60;
/** Fenêtre programmée ; elle est recalculée à chaque ouverture de l'app et à chaque modification. */
export const WINDOW_DAYS = 14;

const TITLES: Record<ReminderKind, string> = {
  pub: 'À publier',
  prep: 'À préparer',
  valid: 'Validation de la marque',
  stats: 'Statistiques à noter',
  report: 'Rapport à envoyer',
  pay: 'Paiement attendu',
  late: 'Paiement en retard',
  event: 'Agenda',
};

export type PlannedNotification = { at: Date; title: string; body: string; collabId?: string };

export function reminderDate(r: Pick<Reminder, 'date' | 'time'>): Date {
  const d = parseISO(r.date);
  const [h, m] = r.time.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

/** Corps de la notification d'un événement : « Tournage : FitLab, 14 h 00 » ou « …, demain à 14 h 00 ». */
function eventBody(e: AgendaEvent): string {
  const when = e.time ? formatTime(e.time) : 'toute la journée';
  return `${eventLabel(e)}, ${e.remind === '1d' ? `demain ${e.time ? 'à ' : ''}${when}` : when}`;
}

/** Rappels et événements futurs des `WINDOW_DAYS` prochains jours, les plus proches d'abord, plafonnés. */
export function planNotifications(collabs: CollabWithItems[], now: Date, events: AgendaEvent[] = []): PlannedNotification[] {
  const today = toISO(now);
  const end = addDays(today, WINDOW_DAYS);
  const limit = parseISO(addDays(end, 1)).getTime();
  const fromReminders = reminders(collabs, today, end, today, { repeatLate: true }).map((r) => ({
    at: reminderDate(r),
    title: TITLES[r.kind],
    body: r.text,
    collabId: r.collabId,
  }));
  const fromEvents = events.flatMap((e) => {
    const at = eventAlertAt(e);
    return at ? [{ at, title: TITLES.event, body: eventBody(e), collabId: e.collabId ?? undefined }] : [];
  });
  return [...fromReminders, ...fromEvents]
    .filter((n) => n.at.getTime() > now.getTime() && n.at.getTime() < limit)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_SCHEDULED);
}
