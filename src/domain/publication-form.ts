/** Ajout et modification d'une publication du planning. */
import { DEFAULT_TIMES } from './collaboration';
import { addDays, isISODate } from './dates';
import { parseCount } from './collaboration-form';
import { parseTime } from './time';
import { CONTENT_TYPES, type ContentType, type ISODate, type Publication } from './types';

/** Étapes proposées (celles de la stratégie, plus « Complément »). */
export const PHASE_SUGGESTIONS = ['Teasing', 'Révélation', 'Lancement', 'Conversion', 'Preuve', 'Rappel', 'Coulisses', 'Dernière chance', 'Complément'];

export type PubForm = {
  collabId: string | null;
  type: ContentType;
  date: ISODate;
  time: string;
  phase: string;
  idea: string;
  /** Durée prévue d'une story, en secondes. */
  seconds: string;
};

export function emptyPubForm(date: ISODate, collabId: string | null): PubForm {
  return { collabId, type: 'story', date, time: DEFAULT_TIMES.story, phase: 'Complément', idea: '', seconds: '15' };
}

export function pubToForm(p: Publication, collabId: string): PubForm {
  return {
    collabId,
    type: p.type,
    date: p.scheduledDate,
    time: p.scheduledTime,
    phase: p.phase,
    idea: p.idea,
    seconds: String(p.plannedSeconds ?? 15),
  };
}

/** Changer de type remet l'heure par défaut du nouveau type si l'heure n'avait pas été changée. */
export function changePubType(f: PubForm, type: ContentType): PubForm {
  const time = parseTime(f.time) === DEFAULT_TIMES[f.type] ? DEFAULT_TIMES[type] : f.time;
  return { ...f, type, time };
}

export function validatePubForm(f: PubForm): string | null {
  if (!f.collabId) return 'Choisis la collaboration.';
  if (!isISODate(f.date)) return 'Choisis une date.';
  if (!parseTime(f.time)) return 'Indique une heure valide, par exemple 19:00 ou 19 h 30.';
  if (f.type === 'story' && !parseCount(f.seconds, 3600)) return 'Indique la durée de la story en secondes.';
  return null;
}

export type PubFields = Pick<Publication, 'type' | 'scheduledDate' | 'scheduledTime' | 'phase' | 'idea' | 'plannedSeconds' | 'actualSeconds'>;

/** Champs à enregistrer. Une publication qui n'est plus une story perd ses durées. */
export function buildPubFields(f: PubForm, existing?: Publication): PubFields {
  const story = f.type === 'story';
  return {
    type: f.type,
    scheduledDate: f.date,
    scheduledTime: parseTime(f.time)!,
    phase: f.phase.trim() || 'Complément',
    idea: f.idea.trim(),
    plannedSeconds: story ? parseCount(f.seconds, 3600) : null,
    actualSeconds: story ? (existing?.actualSeconds ?? null) : null,
  };
}

export function newPublication(fields: PubFields): Omit<Publication, 'id'> {
  return { ...fields, done: false, publishedAt: null, views: null, interactions: null, clicks: null };
}

/** Nombre de contenus par type, recalculé à partir du planning. */
export function countPublications(pubs: Pick<Publication, 'type'>[]): Record<ContentType, number> {
  const counts = Object.fromEntries(CONTENT_TYPES.map((k) => [k, 0])) as Record<ContentType, number>;
  pubs.forEach((p) => counts[p.type]++);
  return counts;
}

/** Nouvelles dates des publications à faire, décalées de `days` jours (les publiées ne bougent pas). */
export function shiftPublications(pubs: Pick<Publication, 'id' | 'done' | 'scheduledDate'>[], days: number) {
  return pubs.filter((p) => !p.done).map((p) => ({ id: p.id, scheduledDate: addDays(p.scheduledDate, days) }));
}

/** Avertissement (non bloquant) si la date sort de la campagne. */
export function outsideCampaign(date: ISODate, c: { startDate: ISODate; endDate: ISODate }): boolean {
  return date < c.startDate || date > c.endDate;
}
