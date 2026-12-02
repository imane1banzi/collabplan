/**
 * Paiements et Finances (docs/SPEC.md § 2.3 onglet 4, § 2.4, § 4.2).
 * Repris de la maquette : `relance`, le bloc « Suivi du paiement », la saisie d'un paiement et `vFinances`.
 */
import { parseMoney } from './collaboration-form';
import { payInfo, type PayStatus } from './collaboration';
import { diffDays, formatLong, formatShort, isISODate } from './dates';
import { formatDH } from './format';
import type { CollabWithItems, Collaboration, ISODate, Payment } from './types';

type PayInfo = ReturnType<typeof payInfo>;

/** Part reçue du budget, en pourcentage entier (0 si pas de budget). */
export function paidPercent(budget: number, paid: number): number {
  return budget ? Math.min(100, Math.round((paid / budget) * 100)) : 0;
}

/** Le message de relance s'affiche si le paiement est en retard ou attendu dans les 7 jours. */
export function needsRelance(c: Pick<Collaboration, 'dueDate'>, p: PayInfo, today: ISODate): boolean {
  return p.status === 'late' || (p.rest > 0 && !!c.dueDate && diffDays(today, c.dueDate) <= 7);
}

/** Message de relance prêt à copier (vouvoiement : il s'adresse à la marque). */
export function relanceMessage(c: Pick<Collaboration, 'brand' | 'contact' | 'dueDate'>, p: Pick<PayInfo, 'rest'>): string {
  const first = (c.contact || '').trim().split(/[ ,]/)[0];
  return (
    `Bonjour${first ? ' ' + first : ''},\n\n` +
    `J'espère que vous allez bien. Je reviens vers vous au sujet du paiement de notre collaboration ${c.brand}. ` +
    `Il reste ${formatDH(p.rest)} à régler${c.dueDate ? ` (échéance du ${formatLong(c.dueDate)})` : ''}.\n\n` +
    `Pouvez-vous me confirmer la date du virement ?\n\n` +
    `Merci beaucoup et belle journée !`
  );
}

/* ---------- Saisie d'un paiement ---------- */

export type PaymentForm = { amount: string; paidOn: ISODate; note: string };

export function emptyPaymentForm(today: ISODate): PaymentForm {
  return { amount: '', paidOn: today, note: '' };
}

export function validatePaymentForm(f: PaymentForm): string | null {
  if (!(parseMoney(f.amount) > 0)) return 'Indique un montant supérieur à 0.';
  if (!isISODate(f.paidOn)) return 'Choisis la date du paiement.';
  return null;
}

export function buildPayment(f: PaymentForm): Omit<Payment, 'id'> {
  return { amount: parseMoney(f.amount), paidOn: f.paidOn, note: f.note.trim() };
}

/** Message de confirmation après l'ajout, calculé sur les paiements à jour. */
export function paymentAddedMessage(
  c: Pick<Collaboration, 'brand' | 'budget' | 'dueDate'>,
  payments: Pick<Payment, 'amount'>[],
  added: number,
  today: ISODate,
): string {
  const p = payInfo(c, payments, today);
  return p.status === 'paid' ? `${c.brand} est entièrement payée` : `Paiement de ${formatDH(added)} ajouté. Reste ${formatDH(p.rest)}`;
}

/** Paiements du plus récent au plus ancien. */
export function paymentsNewestFirst<T extends Pick<Payment, 'paidOn'>>(payments: T[]): T[] {
  return [...payments].sort((a, b) => b.paidOn.localeCompare(a.paidOn));
}

/* ---------- Écran Finances (§ 2.4) ---------- */

export type FinanceRow = { collab: CollabWithItems; paid: number; rest: number; status: PayStatus; percent: number };

export type FinanceSummary = {
  total: number;
  paid: number;
  pending: number;
  late: number;
  /** En retard d'abord, puis à recevoir, puis payées ; à égalité, par date limite. */
  rows: FinanceRow[];
  /** Les 8 derniers paiements reçus, toutes collaborations confondues. */
  recent: { collab: CollabWithItems; payment: Payment }[];
};

const STATUS_ORDER: Record<PayStatus, number> = { late: 0, unpaid: 1, partial: 1, paid: 2 };

export function financeSummary(collabs: CollabWithItems[], today: ISODate): FinanceSummary {
  let total = 0;
  let paid = 0;
  let pending = 0;
  let late = 0;
  const rows: FinanceRow[] = collabs.map((c) => {
    const p = payInfo(c, c.payments, today);
    total += c.budget;
    paid += p.paid;
    if (p.status === 'late') late += p.rest;
    else pending += p.rest;
    return { collab: c, paid: p.paid, rest: p.rest, status: p.status, percent: paidPercent(c.budget, p.paid) };
  });
  rows.sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || (a.collab.dueDate ?? '').localeCompare(b.collab.dueDate ?? ''),
  );
  const recent = collabs
    .flatMap((c) => c.payments.map((payment) => ({ collab: c, payment })))
    .sort((a, b) => b.payment.paidOn.localeCompare(a.payment.paidOn))
    .slice(0, 8);
  return { total, paid, pending, late, rows, recent };
}

/** Sous-titre d'une ligne Finances : `Avant le 20 déc.`, `Échéance 20 déc.` ou `Sans échéance`. */
export function dueText(dueDate: ISODate | null, rest: number): string {
  if (!dueDate) return 'Sans échéance';
  return (rest ? 'Avant le ' : 'Échéance ') + formatShort(dueDate);
}
