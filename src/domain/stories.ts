/**
 * Temps de story (docs/SPEC.md § 4.6), repris de la maquette : `storySummary`, `seqText`,
 * actions « rebalance » et « addstory ». `splitTime` et `storyStats` sont dans `collaboration.ts`.
 */
import { effectiveSeconds, splitTime, storyStats } from './collaboration';
import { formatShort } from './dates';
import { formatDuration } from './format';
import type { PubFields } from './publication-form';
import type { Collaboration, ISODate, Publication } from './types';

/** Durée maximale saisie pour une story ou un temps engagé (1 h). */
export const MAX_STORY_SECONDS = 3600;

type StoryLike = Pick<Publication, 'type' | 'done' | 'plannedSeconds' | 'actualSeconds'>;
type Stats = ReturnType<typeof storyStats>;

/** Séquences de 15 s nécessaires pour une story. */
export function sequences(it: StoryLike): number {
  return Math.ceil(effectiveSeconds(it) / 15);
}

export function totalSequences(pubs: StoryLike[]): number {
  return pubs.filter((p) => p.type === 'story').reduce((a, p) => a + sequences(p), 0);
}

export type StoryAdvice = { message: string; action: null | { kind: 'rebalance' } | { kind: 'add'; seconds: number } };

/** Message sous le résumé et action proposée. */
export function storyAdvice(s: Stats): StoryAdvice {
  const undone = s.count - s.doneCount;
  if (!s.commit) return { message: 'Indique le temps engagé pour suivre ce qu’il reste à publier.', action: null };
  if (s.gap === 0) return { message: 'Ton planning correspond exactement au temps engagé.', action: null };
  if (!undone && s.gap > 0) {
    return {
      message: `Toutes les stories sont publiées, mais il manque ${formatDuration(s.gap)} pour atteindre le temps engagé.`,
      action: { kind: 'add', seconds: s.gap },
    };
  }
  if (!undone) return { message: `Tu as publié ${formatDuration(-s.gap)} de plus que le temps engagé.`, action: null };
  // Écart à la spec (demandé par la cliente) : si tout le temps engagé est déjà publié, répartir
  // mettrait les stories à venir à 0 s. On signale le bonus sans proposer de bouton.
  if (s.remaining === 0) {
    return {
      message: `Tout le temps engagé est déjà publié. Les stories à venir dépassent le contrat de ${formatDuration(-s.gap)} : c’est un bonus pour la marque.`,
      action: null,
    };
  }
  return {
    message:
      s.gap > 0
        ? `Ton planning prévoit ${formatDuration(s.published + s.plannedLeft)} : il manque ${formatDuration(s.gap)} pour atteindre le temps engagé.`
        : `Ton planning dépasse le temps engagé de ${formatDuration(-s.gap)}.`,
    action: { kind: 'rebalance' },
  };
}

/** « Répartir le temps restant » : (engagé − publié) réparti entre les stories à faire, dans l'ordre. */
export function rebalance(
  storyCommitSeconds: number,
  pubs: (StoryLike & Pick<Publication, 'id'>)[],
): { id: string; plannedSeconds: number }[] {
  const s = storyStats(storyCommitSeconds, pubs);
  const undone = pubs.filter((p) => p.type === 'story' && !p.done);
  const split = splitTime(Math.max(0, s.commit - s.published), undone.length);
  return undone.map((p, i) => ({ id: p.id, plannedSeconds: split[i] }));
}

/** Story complémentaire : aujourd'hui (ou au début de la campagne), à 19 h, durée = ce qui manque. */
export function complementStory(c: Pick<Collaboration, 'brand' | 'startDate'>, seconds: number, today: ISODate): PubFields {
  return {
    type: 'story',
    scheduledDate: today < c.startDate ? c.startDate : today,
    scheduledTime: '19:00',
    phase: 'Complément',
    idea: `Story complémentaire pour atteindre le temps engagé avec ${c.brand}.`,
    plannedSeconds: seconds,
    actualSeconds: null,
  };
}

export function complementAddedMessage(seconds: number, date: ISODate): string {
  return `Story de ${formatDuration(seconds)} ajoutée le ${formatShort(date)}`;
}

/** Saisie d'une durée en secondes, bornée à 1 h. Vide → `null`. */
export function parseSeconds(s: string, max = MAX_STORY_SECONDS): number | null {
  const digits = s.replace(/\D/g, '');
  if (!digits) return null;
  return Math.min(max, parseInt(digits, 10));
}

/** Temps engagé à partir des minutes et secondes saisies (secondes bornées à 59, total à 1 h). */
export function commitFromInputs(minutes: string, seconds: string): number {
  return Math.min(MAX_STORY_SECONDS, (parseSeconds(minutes, 60) ?? 0) * 60 + (parseSeconds(seconds, 59) ?? 0));
}
