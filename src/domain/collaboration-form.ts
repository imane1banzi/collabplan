/** Formulaire « Nouvelle collaboration » (docs/SPEC.md § 2.6) : état, validations, conversion. */
import { emptyChecks, generatePlan, pickColorIndex, type PlannedPublication } from './collaboration';
import { addDays, isISODate } from './dates';
import { parseDecimal } from './profile';
import { CONTENT_TYPES, type Collaboration, type ContentType, type ISODate, type Objective, type Payment, type Platform } from './types';

export type CollabForm = {
  brand: string;
  category: string;
  contact: string;
  objective: Objective;
  platforms: Platform[];
  startDate: ISODate;
  endDate: ISODate;
  counts: Record<ContentType, string>;
  storyMinutes: string;
  storySeconds: string;
  promoCode: string;
  link: string;
  hashtags: string;
  needsValidation: boolean;
  notes: string;
  budget: string;
  paid: string;
  dueDate: ISODate | null;
};

/** Valeurs par défaut de la maquette : début dans 3 jours, fin dans 14, paiement dans 30. */
export function emptyCollabForm(today: ISODate): CollabForm {
  return {
    brand: '',
    category: 'Cosmétiques',
    contact: '',
    objective: 'ventes',
    platforms: ['instagram'],
    startDate: addDays(today, 3),
    endDate: addDays(today, 14),
    counts: { story: '3', reel: '1', post: '0', tiktok: '0' },
    storyMinutes: '2',
    storySeconds: '0',
    promoCode: '',
    link: '',
    hashtags: '',
    needsValidation: true,
    notes: '',
    budget: '',
    paid: '',
    dueDate: addDays(today, 30),
  };
}

const MAX_PER_TYPE = 20;
const MAX_STORY_SECONDS = 3600;

/** Entier saisi, borné entre 0 et `max`. Vide ou invalide → 0. */
export function parseCount(s: string, max = MAX_PER_TYPE): number {
  const n = parseInt(s.replace(/\D/g, '') || '0', 10);
  return Math.min(max, Math.max(0, Number.isFinite(n) ? n : 0));
}

/** Montant saisi (« 7 500 », « 7500,50 ») arrondi au centime. */
export function parseMoney(s: string): number {
  return Math.round(parseDecimal(s) * 100) / 100;
}

export function formCounts(f: Pick<CollabForm, 'counts'>): Record<ContentType, number> {
  return Object.fromEntries(CONTENT_TYPES.map((k) => [k, parseCount(f.counts[k])])) as Record<ContentType, number>;
}

export function formStoryCommit(f: Pick<CollabForm, 'counts' | 'storyMinutes' | 'storySeconds'>): number {
  if (!parseCount(f.counts.story)) return 0;
  return Math.min(MAX_STORY_SECONDS, parseCount(f.storyMinutes, 60) * 60 + parseCount(f.storySeconds, 59));
}

/** Première erreur bloquante, avec ce qu'il faut corriger. `null` si tout va bien. */
export function validateCollabForm(f: CollabForm): string | null {
  if (!f.brand.trim()) return 'Indique le nom de la marque.';
  if (!isISODate(f.startDate) || !isISODate(f.endDate)) return 'Choisis une date de début et une date de fin.';
  if (f.endDate < f.startDate) return 'La date de fin doit être après la date de début.';
  const counts = formCounts(f);
  if (!CONTENT_TYPES.some((k) => counts[k] > 0)) return 'Ajoute au moins un contenu à publier (story, reel, post ou TikTok).';
  if (!f.platforms.length) return 'Choisis au moins une plateforme.';
  if (f.dueDate && !isISODate(f.dueDate)) return 'La date limite de paiement n’est pas valide.';
  return null;
}

export type NewCollaboration = {
  collaboration: Omit<Collaboration, 'id'>;
  publications: PlannedPublication[];
  initialPayment: Omit<Payment, 'id'> | null;
};

/**
 * Transforme un formulaire valide en documents Firestore : la collaboration,
 * son planning généré par règles et, si « Déjà payé » est rempli, un premier paiement.
 */
export function buildCollaboration(
  f: CollabForm,
  ctx: { today: ISODate; usedColors: number[]; count: number; vatDefault: boolean; now?: number },
): NewCollaboration {
  const counts = formCounts(f);
  const budget = parseMoney(f.budget);
  const paid = Math.min(parseMoney(f.paid), budget || Infinity);

  const collaboration: Omit<Collaboration, 'id'> = {
    brand: f.brand.trim(),
    category: f.category,
    colorIndex: pickColorIndex(ctx.usedColors, ctx.count),
    platforms: f.platforms,
    objective: f.objective,
    startDate: f.startDate,
    endDate: f.endDate,
    counts,
    storyCommitSeconds: formStoryCommit(f),
    promoCode: f.promoCode.trim().toUpperCase(),
    link: f.link.trim(),
    hashtags: f.hashtags.trim(),
    needsValidation: f.needsValidation,
    budget,
    dueDate: f.dueDate || null,
    contact: f.contact.trim(),
    notes: f.notes.trim(),
    checks: emptyChecks(),
    codeUses: null,
    invoiceNo: null,
    invoiceDate: null,
    invoiceSentAt: null,
    vat: ctx.vatDefault,
    reportSentAt: null,
    createdAt: ctx.now ?? Date.now(),
  };

  return {
    collaboration,
    publications: generatePlan(collaboration),
    initialPayment: paid > 0 ? { paidOn: ctx.today, amount: paid, note: 'Déjà reçu' } : null,
  };
}

/* ---------- Modification d'une collaboration existante ---------- */

export function collabToForm(c: Collaboration): CollabForm {
  return {
    brand: c.brand,
    category: c.category,
    contact: c.contact,
    objective: c.objective,
    platforms: c.platforms,
    startDate: c.startDate,
    endDate: c.endDate,
    counts: Object.fromEntries(CONTENT_TYPES.map((k) => [k, String(c.counts[k] ?? 0)])) as CollabForm['counts'],
    storyMinutes: String(Math.floor(c.storyCommitSeconds / 60)),
    storySeconds: String(c.storyCommitSeconds % 60),
    promoCode: c.promoCode,
    link: c.link,
    hashtags: c.hashtags,
    needsValidation: c.needsValidation,
    notes: c.notes,
    budget: c.budget ? String(c.budget) : '',
    paid: '',
    dueDate: c.dueDate,
  };
}

/** Validation en modification : le nombre de contenus se gère dans le planning, pas ici. */
export function validateCollabEdit(f: CollabForm): string | null {
  return validateCollabForm({ ...f, counts: { story: '1', reel: '0', post: '0', tiktok: '0' } });
}

export type CollabUpdate = Pick<
  Collaboration,
  | 'brand'
  | 'category'
  | 'contact'
  | 'objective'
  | 'platforms'
  | 'startDate'
  | 'endDate'
  | 'storyCommitSeconds'
  | 'promoCode'
  | 'link'
  | 'hashtags'
  | 'needsValidation'
  | 'notes'
  | 'budget'
  | 'dueDate'
>;

/** Champs modifiables. `hasStories` : le temps de story n'est gardé que s'il reste des stories. */
export function buildCollabUpdate(f: CollabForm, hasStories: boolean): CollabUpdate {
  return {
    brand: f.brand.trim(),
    category: f.category,
    contact: f.contact.trim(),
    objective: f.objective,
    platforms: f.platforms,
    startDate: f.startDate,
    endDate: f.endDate,
    storyCommitSeconds: hasStories ? Math.min(MAX_STORY_SECONDS, parseCount(f.storyMinutes, 60) * 60 + parseCount(f.storySeconds, 59)) : 0,
    promoCode: f.promoCode.trim().toUpperCase(),
    link: f.link.trim(),
    hashtags: f.hashtags.trim(),
    needsValidation: f.needsValidation,
    notes: f.notes.trim(),
    budget: parseMoney(f.budget),
    dueDate: f.dueDate || null,
  };
}
