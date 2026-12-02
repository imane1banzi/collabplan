/**
 * Facture (docs/SPEC.md § 4.8), reprise de la maquette : `ensureInvoice`, `invoiceCalc`, `invoiceText`.
 */
import { countsText, platformsText } from './collaboration';
import { formatNumeric, formatShort } from './dates';
import { formatDH } from './format';
import type { CollabWithItems, Collaboration, Payment, Profile } from './types';

export const VAT_RATE = 0.2;

/**
 * Prochain numéro `FAC-AAAA-NNN`, séquentiel par utilisateur, remis à 1 chaque année.
 * Le compteur vit dans le profil (`invoiceCounter`) : un numéro n'est jamais réutilisé,
 * même si la collaboration est supprimée.
 */
export function nextInvoiceNumber(counter: Profile['invoiceCounter'] | undefined, year: number) {
  const last = counter && counter.year === year ? counter.last : 0;
  const n = last + 1;
  return { invoiceNo: `FAC-${year}-${String(n).padStart(3, '0')}`, counter: { year, last: n } };
}

export type InvoiceTotals = { ht: number; tva: number; ttc: number; paid: number; rest: number };

export function invoiceCalc(c: Pick<Collaboration, 'budget' | 'vat'>, payments: Pick<Payment, 'amount'>[]): InvoiceTotals {
  const ht = c.budget;
  const tva = c.vat ? Math.round(ht * VAT_RATE) : 0;
  const ttc = ht + tva;
  const paid = payments.reduce((a, p) => a + Number(p.amount || 0), 0);
  return { ht, tva, ttc, paid, rest: Math.max(0, ttc - paid) };
}

/** Désignation détaillée : `3 stories (2 min au total), 1 reel sur Instagram, du 8 déc. au 20 déc.` */
export function invoiceDetail(c: Pick<Collaboration, 'counts' | 'storyCommitSeconds' | 'platforms' | 'startDate' | 'endDate'>): string {
  return `${countsText(c)} sur ${platformsText(c.platforms)}, du ${formatShort(c.startDate)} au ${formatShort(c.endDate)}`;
}

export const emitterName = (p: Pick<Profile, 'legalName' | 'name'>) => p.legalName.trim() || p.name.trim();

/** Informations de facturation manquantes dans le profil. */
export function missingBillingInfo(p: Profile): string[] {
  const missing: string[] = [];
  if (!emitterName(p)) missing.push('raison sociale');
  if (!p.address.trim()) missing.push('adresse');
  if (!p.ice.trim()) missing.push('ICE');
  if (!p.rib.trim()) missing.push('RIB');
  return missing;
}

/** Facture en texte, à copier dans un email (même contenu que le PDF). */
export function invoiceText(c: CollabWithItems, p: Profile): string {
  const v = invoiceCalc(c, c.payments);
  const date = c.invoiceDate ?? '';
  const lines = [
    `FACTURE N° ${c.invoiceNo ?? ''}`,
    `Date : ${date ? formatNumeric(date) : ''}${c.dueDate ? `, échéance : ${formatNumeric(c.dueDate)}` : ''}`,
    '',
    `Émetteur : ${[emitterName(p), p.address, p.ice ? `ICE ${p.ice}` : '', p.email, p.phone].filter((x) => x.trim()).join(', ')}`,
    `Client : ${c.brand}${c.contact ? `, ${c.contact}` : ''}`,
    '',
    `Campagne d'influence ${c.brand} : ${invoiceDetail(c)}`,
    '',
    `Total HT : ${formatDH(v.ht)}`,
    c.vat ? `TVA 20 % : ${formatDH(v.tva)}` : 'TVA non applicable',
    c.vat ? `Total TTC : ${formatDH(v.ttc)}` : null,
    `Déjà réglé : ${formatDH(v.paid)}`,
    `Reste à payer : ${formatDH(v.rest)}`,
    '',
    `Paiement par virement. RIB : ${p.rib}`,
  ];
  return lines.filter((x) => x !== null).join('\n');
}
