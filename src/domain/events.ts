/** Événements libres de l'agenda : formulaire, affichage, rappels. */
import { addDays, isISODate, parseISO } from './dates';
import type { Reminder } from './reminders';
import { parseTime } from './time';
import { EVENT_CATEGORY_LABELS, type AgendaEvent, type Collaboration, type EventCategory, type EventRemind, type ISODate } from './types';

export type EventForm = {
  title: string;
  category: EventCategory;
  date: ISODate;
  allDay: boolean;
  time: string;
  note: string;
  collabId: string | null;
  remind: EventRemind;
};

export function emptyEventForm(date: ISODate, collabId: string | null = null): EventForm {
  return { title: '', category: 'tournage', date, allDay: false, time: '10:00', note: '', collabId, remind: '1h' };
}

export function eventToForm(e: AgendaEvent): EventForm {
  return {
    title: e.title,
    category: e.category,
    date: e.date,
    allDay: e.time === null,
    time: e.time ?? '10:00',
    note: e.note,
    collabId: e.collabId,
    remind: e.remind,
  };
}

export function validateEventForm(f: EventForm): string | null {
  if (!f.title.trim()) return "Donne un titre à l'événement.";
  if (!isISODate(f.date)) return 'Choisis une date.';
  if (!f.allDay && !parseTime(f.time)) return 'Indique une heure valide, par exemple 10:00 ou 14 h 30.';
  return null;
}

export function buildEvent(f: EventForm): Omit<AgendaEvent, 'id' | 'createdAt'> {
  return {
    title: f.title.trim(),
    category: f.category,
    date: f.date,
    time: f.allDay ? null : parseTime(f.time),
    note: f.note.trim(),
    collabId: f.collabId,
    // « 1 h avant » n'a pas de sens pour une journée entière : rappel le jour même à 9 h.
    remind: f.allDay && f.remind === '1h' ? 'at' : f.remind,
  };
}

/** Événements d'un jour : journées entières d'abord, puis par heure. */
export function eventsOn(events: AgendaEvent[], date: ISODate): AgendaEvent[] {
  return events.filter((e) => e.date === date).sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''));
}

export function eventLabel(e: Pick<AgendaEvent, 'title' | 'category'>): string {
  return e.category === 'autre' ? e.title : `${EVENT_CATEGORY_LABELS[e.category]} : ${e.title}`;
}

/** Événements de la période, au format des rappels (pour « Rappels des 7 prochains jours »). Heure vide = journée. */
export function eventEntries(events: AgendaEvent[], from: ISODate, to: ISODate, collabs: Pick<Collaboration, 'id' | 'colorIndex'>[]): Reminder[] {
  return events
    .filter((e) => e.date >= from && e.date <= to)
    .map((e) => ({
      date: e.date,
      time: e.time ?? '',
      kind: 'event' as const,
      text: eventLabel(e),
      collabId: e.collabId ?? undefined,
      colorIndex: collabs.find((c) => c.id === e.collabId)?.colorIndex ?? -1,
      eventId: e.id,
    }));
}

/** Moment du rappel d'un événement, ou `null` sans rappel. Journée entière : 9 h. */
export function eventAlertAt(e: Pick<AgendaEvent, 'date' | 'time' | 'remind'>): Date | null {
  if (e.remind === 'none') return null;
  const [h, m] = (e.time ?? '09:00').split(':').map(Number);
  const base = parseISO(e.remind === '1d' ? addDays(e.date, -1) : e.date);
  base.setHours(h, m, 0, 0);
  if (e.remind === '1h' && e.time) base.setHours(base.getHours() - 1);
  return base;
}
