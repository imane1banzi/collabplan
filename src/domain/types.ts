/**
 * Modèle de données (docs/SPEC.md § 3), transposé pour Firestore :
 *   users/{uid}                                   → Profile (réseaux inclus dans `networks`)
 *   users/{uid}/collaborations/{id}               → Collaboration
 *   users/{uid}/collaborations/{id}/publications  → Publication
 *   users/{uid}/collaborations/{id}/payments      → Payment
 * Dates sans heure : chaîne `YYYY-MM-DD`. Heures : `HH:MM`. Montants : nombres en DH. Durées : secondes.
 */

export const PLATFORMS = ['instagram', 'tiktok', 'facebook', 'youtube'] as const;
export type Platform = (typeof PLATFORMS)[number];

export const CONTENT_TYPES = ['story', 'reel', 'post', 'tiktok'] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const OBJECTIVES = ['ventes', 'notoriete', 'lancement', 'evenement'] as const;
export type Objective = (typeof OBJECTIVES)[number];

export const PLATFORM_LABELS: Record<Platform, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  facebook: 'Facebook',
  youtube: 'YouTube',
};

export const TYPE_LABELS: Record<ContentType, string> = { story: 'Story', reel: 'Reel', post: 'Post', tiktok: 'TikTok' };

export type ISODate = string; // YYYY-MM-DD
export type HHMM = string; // HH:MM

export type SocialAccount = {
  followers: number;
  /** En pourcentage, comme saisi : 4.1 = 4,1 %. */
  engagement: number;
};

export type Profile = {
  name: string;
  handle: string;
  niche: string;
  city: string;
  email: string;
  phone: string;
  legalName: string;
  ice: string;
  address: string;
  rib: string;
  vatDefault: boolean;
  networks: Record<Platform, SocialAccount>;
  rates: Record<ContentType, number>;
  /** Compteur pour la numérotation FAC-AAAA-NNN. */
  invoiceCounter: { year: number; last: number };
  createdAt: number;
};

export type Checks = {
  mention: boolean;
  code: boolean;
  link: boolean;
  valid: boolean;
  stats: boolean;
  invoice: boolean;
  report: boolean;
};

export type Collaboration = {
  id: string;
  brand: string;
  category: string;
  colorIndex: number; // 0..5, index dans palettes.*.brands
  platforms: Platform[];
  objective: Objective;
  startDate: ISODate;
  endDate: ISODate;
  counts: Record<ContentType, number>;
  storyCommitSeconds: number;
  promoCode: string;
  link: string;
  hashtags: string;
  needsValidation: boolean;
  budget: number;
  dueDate: ISODate | null;
  contact: string;
  notes: string;
  checks: Checks;
  codeUses: number | null;
  invoiceNo: string | null;
  invoiceDate: ISODate | null;
  invoiceSentAt: number | null;
  vat: boolean;
  reportSentAt: number | null;
  createdAt: number;
};

export type Publication = {
  id: string;
  type: ContentType;
  scheduledDate: ISODate;
  scheduledTime: HHMM;
  phase: string;
  idea: string;
  done: boolean;
  publishedAt: number | null;
  plannedSeconds: number | null; // stories uniquement
  actualSeconds: number | null;
  views: number | null;
  interactions: number | null;
  clicks: number | null;
};

export type Payment = {
  id: string;
  paidOn: ISODate;
  amount: number;
  note: string;
};

export function emptyNetworks(): Record<Platform, SocialAccount> {
  return {
    instagram: { followers: 0, engagement: 0 },
    tiktok: { followers: 0, engagement: 0 },
    facebook: { followers: 0, engagement: 0 },
    youtube: { followers: 0, engagement: 0 },
  };
}

export function defaultProfile(email: string, name = ''): Profile {
  return {
    name,
    handle: '',
    niche: '',
    city: '',
    email,
    phone: '',
    legalName: '',
    ice: '',
    address: '',
    rib: '',
    vatDefault: false,
    networks: emptyNetworks(),
    rates: { story: 0, reel: 0, post: 0, tiktok: 0 },
    invoiceCounter: { year: new Date().getFullYear(), last: 0 },
    createdAt: Date.now(),
  };
}

/** Une collaboration avec ses sous-collections (publications et paiements triés). */
export type CollabWithItems = Collaboration & { publications: Publication[]; payments: Payment[] };

/* ---------- Événements libres de l'agenda (ajout hors spec, demandé par la cliente) ---------- */

export const EVENT_CATEGORIES = ['tournage', 'rendezvous', 'evenement', 'colis', 'autre'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  tournage: 'Tournage',
  rendezvous: 'Rendez-vous',
  evenement: 'Événement',
  colis: 'Colis à recevoir',
  autre: 'Autre',
};

export const EVENT_REMINDS = ['none', 'at', '1h', '1d'] as const;
export type EventRemind = (typeof EVENT_REMINDS)[number];

export const EVENT_REMIND_LABELS: Record<EventRemind, string> = {
  none: 'Pas de rappel',
  at: "À l'heure",
  '1h': '1 h avant',
  '1d': 'La veille',
};

/** `users/{uid}/events/{id}` */
export type AgendaEvent = {
  id: string;
  title: string;
  category: EventCategory;
  date: ISODate;
  /** `null` : toute la journée. */
  time: HHMM | null;
  note: string;
  collabId: string | null;
  remind: EventRemind;
  createdAt: number;
};
