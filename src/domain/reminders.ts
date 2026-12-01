/**
 * Rappels (docs/SPEC.md § 4.5), repris de `reminders` dans la maquette,
 * et résumés de l'écran Aujourd'hui (argent, temps de story, titre).
 */
import { collabPhase, payInfo, plural, storyStats, type PayStatus } from './collaboration';
import { addDays, formatShort } from './dates';
import { formatDH, formatDuration } from './format';
import { TYPE_LABELS, type CollabWithItems, type HHMM, type ISODate, type Publication } from './types';

export type ReminderKind = 'prep' | 'valid' | 'pub' | 'stats' | 'report' | 'pay' | 'late' | 'event';

export type Reminder = {
  date: ISODate;
  time: HHMM;
  kind: ReminderKind;
  text: string;
  /** Absent pour un événement libre sans collaboration. */
  collabId?: string;
  /** Index de couleur de marque, -1 sans marque. */
  colorIndex: number;
  pubId?: string;
  eventId?: string;
};

/**
 * Rappels entre `from` et `to` inclus, triés par date et heure.
 * `repeatLate` : la relance d'un paiement en retard est répétée chaque jour de la période
 * (pour les notifications) ; sinon elle n'apparaît qu'aujourd'hui, comme dans la maquette.
 */
export function reminders(
  collabs: CollabWithItems[],
  from: ISODate,
  to: ISODate,
  today: ISODate,
  opts: { repeatLate?: boolean } = {},
): Reminder[] {
  const out: Reminder[] = [];
  collabs.forEach((c) => {
    const push = (date: ISODate, time: HHMM, kind: ReminderKind, text: string, it?: Publication) => {
      if (date >= from && date <= to) out.push({ date, time, kind, text, collabId: c.id, colorIndex: c.colorIndex, pubId: it?.id });
    };
    c.publications.forEach((it) => {
      const L = TYPE_LABELS[it.type];
      if (!it.done) {
        if (it.type !== 'story') push(addDays(it.scheduledDate, -2), '10:00', 'prep', `Préparer : ${L} ${c.brand} (tournage et montage)`, it);
        if (c.needsValidation && it.type !== 'story')
          push(addDays(it.scheduledDate, -1), '11:00', 'valid', `Envoyer à ${c.brand} pour validation : ${L} du ${formatShort(it.scheduledDate)}`, it);
        const dur = it.type === 'story' && it.plannedSeconds ? ` (${formatDuration(it.plannedSeconds)})` : '';
        push(it.scheduledDate, it.scheduledTime, 'pub', `Publier : ${L} ${c.brand}${dur}`, it);
      } else {
        push(addDays(it.scheduledDate, 3), '10:00', 'stats', `Noter les stats : ${L} ${c.brand} du ${formatShort(it.scheduledDate)}`, it);
      }
    });
    if (!c.checks?.report && c.publications.length && c.publications.every((i) => i.done)) {
      const rd = addDays(c.endDate, 2);
      push(rd < today ? today : rd, '10:00', 'report', `Envoyer le rapport de fin de campagne à ${c.brand}`);
    }
    const p = payInfo(c, c.payments, today);
    if (p.rest > 0 && c.dueDate) {
      if (p.status === 'late') {
        const text = `Relancer ${c.brand} : ${formatDH(p.rest)} en retard depuis le ${formatShort(c.dueDate)}`;
        if (opts.repeatLate) for (let d = from < today ? today : from; d <= to; d = addDays(d, 1)) push(d, '09:00', 'late', text);
        else push(today, '09:00', 'late', text);
      } else push(c.dueDate, '09:00', 'pay', `Paiement attendu de ${c.brand} : ${formatDH(p.rest)}`);
    }
  });
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

/** Regroupe par jour, dans l'ordre. */
export function groupByDate<T extends { date: ISODate }>(list: T[]): [ISODate, T[]][] {
  const map = new Map<ISODate, T[]>();
  list.forEach((r) => map.set(r.date, [...(map.get(r.date) ?? []), r]));
  return [...map.entries()];
}

/* ---------- Écran Aujourd'hui ---------- */

export type DayItem = { collab: CollabWithItems; pub: Publication };

/** Publications d'un jour, toutes collaborations confondues, triées par heure. */
export function publicationsOn(collabs: CollabWithItems[], date: ISODate): DayItem[] {
  const out: DayItem[] = [];
  collabs.forEach((c) => c.publications.forEach((p) => p.scheduledDate === date && out.push({ collab: c, pub: p })));
  return out.sort((a, b) => a.pub.scheduledTime.localeCompare(b.pub.scheduledTime));
}

export function todayHeadline(items: DayItem[]): string {
  const left = items.filter((x) => !x.pub.done).length;
  if (!items.length) return "Rien à publier aujourd'hui";
  if (!left) return "Tout est publié pour aujourd'hui";
  return `${plural(left, 'publication')} à faire aujourd'hui`;
}

/** Collaborations en cours ou à venir, pour les anneaux, par date de début. */
export function ringCollabs(collabs: CollabWithItems[], today: ISODate): CollabWithItems[] {
  return collabs.filter((c) => collabPhase(c, today) !== 'done').sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export type MoneySummary = {
  receivedThisMonth: number;
  pending: number;
  late: number;
  /** Paiements à recevoir : en retard d'abord, puis par date limite. */
  toReceive: { collab: CollabWithItems; rest: number; status: PayStatus }[];
};

export function moneySummary(collabs: CollabWithItems[], today: ISODate): MoneySummary {
  const month = today.slice(0, 7);
  let receivedThisMonth = 0;
  let pending = 0;
  let late = 0;
  const toReceive: MoneySummary['toReceive'] = [];
  collabs.forEach((c) => {
    c.payments.forEach((p) => {
      if (p.paidOn.slice(0, 7) === month) receivedThisMonth += Number(p.amount);
    });
    const p = payInfo(c, c.payments, today);
    if (p.status === 'late') late += p.rest;
    else pending += p.rest;
    if (p.rest > 0) toReceive.push({ collab: c, rest: p.rest, status: p.status });
  });
  toReceive.sort(
    (a, b) =>
      (a.status === 'late' ? -1 : 0) - (b.status === 'late' ? -1 : 0) || (a.collab.dueDate ?? '').localeCompare(b.collab.dueDate ?? ''),
  );
  return { receivedThisMonth, pending, late, toReceive };
}

/** Collaborations à afficher dans « Temps de story par marque ». */
export function storyOverview(collabs: CollabWithItems[], today: ISODate) {
  return collabs
    .filter((c) => c.publications.some((p) => p.type === 'story'))
    .map((c) => ({ collab: c, stats: storyStats(c.storyCommitSeconds, c.publications) }))
    .filter((x) => collabPhase(x.collab, today) !== 'done' || x.stats.remaining > 0);
}
