/**
 * Règles métier d'une collaboration, reprises de prototype/collabplan-prototype.html
 * (`generatePlan`, `splitTime`, `checklist`, `caption`, `payInfo`, `storyStats`, `phaseOf`).
 */
import { addDays, diffDays } from './dates';
import { formatDuration } from './format';
import {
  CONTENT_TYPES,
  PLATFORM_LABELS,
  type Checks,
  type Collaboration,
  type ContentType,
  type HHMM,
  type ISODate,
  type Objective,
  type Payment,
  type Platform,
  type Publication,
} from './types';

/* ---------- Libellés ---------- */

export const OBJECTIVE_LABELS: Record<Objective, string> = {
  ventes: 'Ventes',
  notoriete: 'Notoriété',
  lancement: 'Lancement produit',
  evenement: 'Événement',
};

export const CATEGORIES = ['Cosmétiques', 'Mode', 'Food & boissons', 'Sport', 'Voyage', 'Tech', 'Décoration', 'Autre'] as const;

const SINGULAR: Record<ContentType, string> = { story: 'story', reel: 'reel', post: 'post', tiktok: 'TikTok' };
const PLURAL: Record<ContentType, string> = { story: 'stories', reel: 'reels', post: 'posts', tiktok: 'TikToks' };

/** `(story, 3)` → `stories`. */
export function contentLabel(type: ContentType, n: number): string {
  return n > 1 ? PLURAL[type] : SINGULAR[type];
}

/** `3 publications`, `1 jour`. */
export function plural(n: number, word: string, pluralWord = `${word}s`): string {
  return `${n} ${n > 1 ? pluralWord : word}`;
}

/** `[a, b, c]` → `a, b et c`. */
export function joinFr(list: string[]): string {
  if (list.length < 2) return list.join('');
  return `${list.slice(0, -1).join(', ')} et ${list[list.length - 1]}`;
}

export function platformsText(platforms: Platform[]): string {
  return joinFr(platforms.map((p) => PLATFORM_LABELS[p]));
}

export const DEFAULT_TIMES: Record<ContentType, HHMM> = { story: '19:00', reel: '18:30', tiktok: '20:30', post: '12:00' };

/* ---------- Statut ---------- */

export type CollabPhase = 'upcoming' | 'active' | 'done';

export function collabPhase(c: Pick<Collaboration, 'startDate' | 'endDate'>, today: ISODate): CollabPhase {
  if (c.startDate > today) return 'upcoming';
  if (c.endDate < today) return 'done';
  return 'active';
}

export const PHASE_FILTERS: { key: 'all' | CollabPhase; label: string }[] = [
  { key: 'all', label: 'Toutes' },
  { key: 'active', label: 'En cours' },
  { key: 'upcoming', label: 'À venir' },
  { key: 'done', label: 'Terminées' },
];

/* ---------- Planning ---------- */

/** Répartit `total` secondes entre `n` stories par pas de 5 s ; le reste va aux premières. */
export function splitTime(total: number, n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(total / n / 5) * 5;
  const arr = Array<number>(n).fill(base);
  let rest = total - base * n;
  let i = 0;
  while (rest >= 5) {
    arr[i % n] += 5;
    rest -= 5;
    i++;
  }
  arr[0] += rest;
  return arr;
}

export type PlanInput = Pick<
  Collaboration,
  'brand' | 'objective' | 'startDate' | 'endDate' | 'counts' | 'storyCommitSeconds' | 'promoCode'
>;

export type PlannedPublication = Omit<Publication, 'id'>;

const VIDEO_POSITIONS = [0.2, 0.55, 0.8, 0.4, 0.95, 0.65, 0.3, 0.9, 0.5, 0.7];
const EXTRA_STORY_POSITIONS = [0.42, 0.75, 0.12, 0.5, 0.88, 0.33, 0.68, 0.95, 0.05, 0.58, 0.82, 0.2, 0.46, 0.9, 0.36, 0.7];

function videoIdea(type: ContentType, first: boolean, B: string): string {
  if (type === 'reel')
    return first
      ? `Reel « ma routine avec ${B} » : accroche dans les 2 premières secondes, produit visible dès le début, sous-titres.`
      : `Deuxième reel : tuto ou 3 astuces avec ${B}, en reprenant les questions reçues en DM.`;
  if (type === 'tiktok')
    return first
      ? `TikTok « j'ai testé ${B} pendant 7 jours » : format face caméra, réponse aux commentaires ensuite.`
      : `TikTok en réponse à un commentaire sur ${B} : montre le détail que ta communauté demande.`;
  return first
    ? `Post carrousel de 5 photos : raconte pourquoi tu as choisi ${B}, dernière photo avec l'offre.`
    : `Post récap : tes résultats ou tes looks avec ${B}, légende qui invite à commenter.`;
}

export function comparePublications(a: Pick<Publication, 'scheduledDate' | 'scheduledTime'>, b: Pick<Publication, 'scheduledDate' | 'scheduledTime'>): number {
  return (a.scheduledDate + a.scheduledTime).localeCompare(b.scheduledDate + b.scheduledTime);
}

/** Génère le planning par règles (docs/SPEC.md § 4.3), trié par date et heure. */
export function generatePlan(c: PlanInput): PlannedPublication[] {
  const N = Math.max(1, diffDays(c.startDate, c.endDate) + 1);
  const at = (p: number) => addDays(c.startDate, Math.round(p * (N - 1)));
  const B = c.brand;
  const items: PlannedPublication[] = [];
  const add = (type: ContentType, p: number, time: HHMM, phase: string, idea: string) =>
    items.push({
      type,
      scheduledDate: at(p),
      scheduledTime: time,
      phase,
      idea,
      done: false,
      publishedAt: null,
      plannedSeconds: null,
      actualSeconds: null,
      views: null,
      interactions: null,
      clicks: null,
    });

  const videos: ContentType[] = [];
  (['reel', 'tiktok', 'post'] as const).forEach((t) => {
    for (let i = 0; i < (c.counts[t] || 0); i++) videos.push(t);
  });
  videos.forEach((t, i) => {
    const first = i === 0;
    const phase = first ? (c.objective === 'lancement' ? 'Révélation' : 'Lancement') : 'Rappel';
    add(t, VIDEO_POSITIONS[i % VIDEO_POSITIONS.length], DEFAULT_TIMES[t], phase, videoIdea(t, first, B));
  });

  const code = c.promoCode;
  const codeTxt = code ? ` avec le code ${code}` : '';
  const slots: [number, HHMM, string, string][] = [
    [0.25, '20:00', 'Conversion', `Montre le produit en main${codeTxt}, ajoute le sticker lien et explique en une phrase pourquoi il te plaît.`],
    [
      1,
      '12:30',
      'Dernière chance',
      code
        ? `Dernier rappel : le code ${code} se termine bientôt. Récap des avantages en 3 stories.`
        : `Dernier rappel de l'offre ${B} en 3 stories, avec le lien.`,
    ],
    [0, '19:00', 'Teasing', `Déballage du colis ${B} + sondage « Vous devinez ce que c'est ? ».`],
    [0.6, '19:30', 'Preuve', `Ton avis honnête après quelques jours d'utilisation, avec un avant/après si possible.`],
  ];
  for (let i = 0; i < (c.counts.story || 0); i++) {
    if (i < slots.length) {
      const [p, time, phase, idea] = slots[i];
      add('story', p, time, phase, idea);
    } else {
      const p = EXTRA_STORY_POSITIONS[(i - slots.length) % EXTRA_STORY_POSITIONS.length];
      add('story', p, '18:00', 'Coulisses', `Coulisses : comment ${B} s'intègre dans ta journée + boîte à questions.`);
    }
  }

  items.sort(comparePublications);
  const stories = items.filter((i) => i.type === 'story');
  const durations = c.storyCommitSeconds > 0 ? splitTime(c.storyCommitSeconds, stories.length) : stories.map(() => 15);
  stories.forEach((it, i) => (it.plannedSeconds = durations[i]));
  return items;
}

/* ---------- Stratégie ---------- */

export const ANGLES: Record<Objective, (brand: string) => string> = {
  ventes: () =>
    `Faire acheter : le code promo et le lien sont au centre. On répète l'offre plusieurs fois et on crée de l'urgence en fin de campagne.`,
  notoriete: (b) =>
    `Faire découvrir ${b} : on mise sur le storytelling et la portée, avec des formats qui se partagent (reels, TikTok).`,
  lancement: () => `Créer de l'attente avant la sortie, révéler le produit le jour J, puis rassurer avec ton avis.`,
  evenement: () => `Annoncer l'événement, le faire vivre en direct en stories, puis remercier et partager les temps forts.`,
};

export const GOALS: Record<Objective, string[]> = {
  ventes: ['Utilisations du code promo', 'Clics sur le lien', 'Réponses en DM sur le produit'],
  notoriete: ['Vues des reels et TikToks', 'Partages et enregistrements', 'Nouveaux abonnés de la marque'],
  lancement: ['Vues du contenu de révélation', 'Réponses au sondage teasing', 'Clics le jour de la sortie'],
  evenement: ['Vues des stories en direct', 'Personnes venues grâce à toi', "Mentions reçues après l'événement"],
};

export type StrategyStep<P extends Pick<Publication, 'phase' | 'scheduledDate' | 'scheduledTime'>> = { name: string; items: P[] };

/** Regroupe les publications par étape, dans l'ordre de leur première publication. */
export function strategySteps<P extends Pick<Publication, 'phase' | 'scheduledDate' | 'scheduledTime'>>(pubs: P[]): StrategyStep<P>[] {
  const steps: StrategyStep<P>[] = [];
  [...pubs].sort(comparePublications).forEach((it) => {
    let s = steps.find((x) => x.name === it.phase);
    if (!s) steps.push((s = { name: it.phase, items: [] }));
    s.items.push(it);
  });
  return steps;
}

/** Liste « À vérifier » (docs/SPEC.md § 4.4). */
export function checklist(c: Pick<Collaboration, 'promoCode' | 'link' | 'needsValidation'>): [keyof Checks, string][] {
  const l: [keyof Checks, string][] = [['mention', 'Mention « Collaboration commerciale » visible sur chaque contenu']];
  if (c.promoCode) l.push(['code', `Code ${c.promoCode} lisible à l'écran`]);
  if (c.link) l.push(['link', 'Sticker lien ajouté sur les stories de conversion']);
  if (c.needsValidation) l.push(['valid', 'Vidéos envoyées à la marque pour validation']);
  l.push(
    ['stats', 'Captures des statistiques gardées après chaque publication'],
    ['invoice', 'Facture envoyée à la marque'],
    ['report', 'Rapport de fin de campagne envoyé'],
  );
  return l;
}

/** Légende prête à coller sous une publication. */
export function caption(c: Pick<Collaboration, 'brand' | 'promoCode' | 'link' | 'hashtags'>): string {
  return [
    `Collaboration commerciale avec ${c.brand}`,
    c.promoCode ? `Code promo : ${c.promoCode}` : '',
    c.link ? `Lien : ${c.link}` : '',
    c.hashtags || '',
  ]
    .filter(Boolean)
    .join('\n');
}

/** `3 stories (2 min au total), 1 reel` */
export function countsText(c: Pick<Collaboration, 'counts' | 'storyCommitSeconds'>): string {
  return CONTENT_TYPES.filter((k) => c.counts[k])
    .map((k) => {
      const n = c.counts[k];
      const extra = k === 'story' && c.storyCommitSeconds ? ` (${formatDuration(c.storyCommitSeconds)} au total)` : '';
      return `${n} ${contentLabel(k, n)}${extra}`;
    })
    .join(', ');
}

/* ---------- Paiement (§ 4.2) ---------- */

export type PayStatus = 'paid' | 'partial' | 'unpaid' | 'late';

export const PAY_STATUS_LABELS: Record<PayStatus, string> = {
  paid: 'Payé',
  partial: 'Partiellement payé',
  unpaid: 'Non payé',
  late: 'En retard',
};

export function payInfo(
  c: Pick<Collaboration, 'budget' | 'dueDate'>,
  payments: Pick<Payment, 'amount'>[],
  today: ISODate,
): { paid: number; rest: number; status: PayStatus } {
  const paid = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const rest = Math.max(0, c.budget - paid);
  let status: PayStatus;
  if (c.budget > 0 && rest === 0) status = 'paid';
  else if (c.dueDate && c.dueDate < today) status = 'late';
  else if (paid > 0) status = 'partial';
  else status = 'unpaid';
  return { paid, rest, status };
}

/* ---------- Temps de story (§ 4.6) ---------- */

type StoryLike = Pick<Publication, 'type' | 'done' | 'plannedSeconds' | 'actualSeconds'>;

/** Durée réelle si la story est publiée et renseignée, sinon durée prévue. */
export function effectiveSeconds(it: StoryLike): number {
  return it.done && it.actualSeconds != null ? it.actualSeconds : it.plannedSeconds || 0;
}

export function storyStats(storyCommitSeconds: number, pubs: StoryLike[]) {
  const stories = pubs.filter((i) => i.type === 'story');
  const commit = storyCommitSeconds || 0;
  const planned = stories.reduce((a, i) => a + (i.plannedSeconds || 0), 0);
  const done = stories.filter((i) => i.done);
  const published = done.reduce((a, i) => a + effectiveSeconds(i), 0);
  const plannedLeft = stories.filter((i) => !i.done).reduce((a, i) => a + (i.plannedSeconds || 0), 0);
  return {
    commit,
    planned,
    published,
    plannedLeft,
    remaining: Math.max(0, commit - published),
    gap: commit ? commit - (published + plannedLeft) : 0,
    count: stories.length,
    doneCount: done.length,
  };
}

/* ---------- Budget conseillé ---------- */

export function estimateBudget(counts: Record<ContentType, number>, rates: Record<ContentType, number>): number {
  return CONTENT_TYPES.reduce((s, k) => s + (counts[k] || 0) * (rates[k] || 0), 0);
}

/* ---------- Couleur de marque ---------- */

/** Première couleur libre parmi les 6, sinon tour à tour. */
export function pickColorIndex(used: number[], count: number): number {
  for (let i = 0; i < 6; i++) if (!used.includes(i)) return i;
  return count % 6;
}

export function emptyChecks(): Checks {
  return { mention: false, code: false, link: false, valid: false, stats: false, invoice: false, report: false };
}

