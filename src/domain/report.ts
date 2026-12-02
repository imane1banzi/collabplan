/**
 * Rapport de fin de campagne (docs/SPEC.md § 4.7), repris de la maquette : `reportData`, `reportText`.
 */
import { contentLabel, platformsText, storyStats } from './collaboration';
import { formatShort } from './dates';
import { formatDH, formatDuration } from './format';
import { CONTENT_TYPES, TYPE_LABELS, type CollabWithItems, type ContentType, type Publication } from './types';

/** `12345` → `12 345` (sans Intl, absent de certains moteurs JS mobiles). */
export function formatNumber(n: number): string {
  return Math.round(Number(n || 0))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** `12400` → `12,4 k`, `950` → `950`. */
export function formatK(n: number): string {
  n = Number(n || 0);
  if (n < 1000) return String(Math.round(n));
  const [int, dec] = (Math.round(n / 100) / 10).toFixed(1).split('.');
  return `${formatNumber(Number(int))}${dec === '0' ? '' : ',' + dec} k`;
}

/** `4.237` → `4,2 %`. */
export function formatPercent(n: number): string {
  return `${n.toFixed(1).replace('.', ',')} %`;
}

export type ReportData = {
  done: Publication[];
  views: number;
  interactions: number;
  clicks: number;
  /** En pourcentage : 4.2 = 4,2 %. */
  engagement: number;
  /** Coût pour 1 000 vues, en DH. */
  cpm: number;
  /** Publication avec le plus de vues (la première en cas d'égalité), `null` sans vues. */
  best: Publication | null;
};

export function reportData(c: Pick<CollabWithItems, 'budget' | 'publications'>): ReportData {
  const done = c.publications.filter((p) => p.done);
  let views = 0;
  let interactions = 0;
  let clicks = 0;
  let best: Publication | null = null;
  done.forEach((p) => {
    views += p.views || 0;
    interactions += p.interactions || 0;
    clicks += p.clicks || 0;
    if ((p.views || 0) > (best?.views || 0)) best = p;
  });
  return {
    done,
    views,
    interactions,
    clicks,
    engagement: views ? (interactions / views) * 100 : 0,
    cpm: views ? (c.budget / views) * 1000 : 0,
    best,
  };
}

/** Résumé texte à envoyer à la marque (vouvoiement). */
export function reportText(c: CollabWithItems, signature: string): string {
  const r = reportData(c);
  const counts: Partial<Record<ContentType, number>> = {};
  r.done.forEach((p) => (counts[p.type] = (counts[p.type] || 0) + 1));
  const byType = CONTENT_TYPES.filter((k) => counts[k]).map((k) => `${counts[k]} ${contentLabel(k, counts[k]!)}`);
  const L = [
    `Bilan de la campagne ${c.brand}`,
    `Du ${formatShort(c.startDate)} au ${formatShort(c.endDate)}, sur ${platformsText(c.platforms)}`,
    '',
    `Publications : ${r.done.length} sur ${c.publications.length}${byType.length ? ` (${byType.join(', ')})` : ''}`,
    `Vues totales : ${formatNumber(r.views)}`,
    `Interactions : ${formatNumber(r.interactions)} (taux d'engagement ${formatPercent(r.engagement)})`,
    `Clics sur le lien : ${formatNumber(r.clicks)}`,
  ];
  const s = storyStats(c.storyCommitSeconds, c.publications);
  if (s.commit) L.push(`Temps de story publié : ${formatDuration(s.published)} sur ${formatDuration(s.commit)} engagées`);
  if (c.promoCode) L.push(`Utilisations du code ${c.promoCode} : ${formatNumber(c.codeUses || 0)}`);
  if (r.views) L.push(`Coût pour 1 000 vues : ${formatDH(r.cpm)}`);
  if (r.best) L.push(`Meilleure publication : ${TYPE_LABELS[r.best.type]} du ${formatShort(r.best.scheduledDate)} (${formatNumber(r.best.views || 0)} vues)`);
  L.push('', 'Merci pour votre confiance, au plaisir de travailler à nouveau ensemble !');
  if (signature.trim()) L.push(signature.trim());
  return L.join('\n');
}

/** Saisie d'une statistique : chiffres seulement, vide → `null`. */
export function parseStat(s: string): number | null {
  const digits = s.replace(/\D/g, '');
  return digits ? parseInt(digits, 10) : null;
}
