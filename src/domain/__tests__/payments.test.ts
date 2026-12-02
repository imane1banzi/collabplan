import { emptyChecks, payInfo } from '../collaboration';
import {
  buildPayment,
  dueText,
  emptyPaymentForm,
  financeSummary,
  needsRelance,
  paidPercent,
  paymentAddedMessage,
  paymentsNewestFirst,
  relanceMessage,
  validatePaymentForm,
} from '../payments';
import type { CollabWithItems, Payment } from '../types';

const today = '2026-12-10';

function pay(id: string, paidOn: string, amount: number, note = ''): Payment {
  return { id, paidOn, amount, note };
}

function collab(over: Partial<CollabWithItems> = {}): CollabWithItems {
  return {
    id: 'c1',
    brand: 'Belle Peau',
    category: 'Cosmétiques',
    colorIndex: 0,
    platforms: ['instagram'],
    objective: 'ventes',
    startDate: '2026-12-08',
    endDate: '2026-12-20',
    counts: { story: 0, reel: 1, post: 0, tiktok: 0 },
    storyCommitSeconds: 0,
    promoCode: '',
    link: '',
    hashtags: '',
    needsValidation: false,
    budget: 8000,
    dueDate: '2026-12-30',
    contact: '',
    notes: '',
    checks: emptyChecks(),
    codeUses: null,
    invoiceNo: null,
    invoiceDate: null,
    invoiceSentAt: null,
    vat: false,
    reportSentAt: null,
    createdAt: 0,
    publications: [],
    payments: [],
    ...over,
  };
}

describe('paidPercent', () => {
  it('arrondit et plafonne à 100', () => {
    expect(paidPercent(8000, 3000)).toBe(38);
    expect(paidPercent(8000, 9000)).toBe(100);
    expect(paidPercent(0, 500)).toBe(0);
  });
});

describe('needsRelance', () => {
  const info = (c: CollabWithItems) => payInfo(c, c.payments, today);

  it('en retard', () => {
    const c = collab({ dueDate: '2026-12-01' });
    expect(needsRelance(c, info(c), today)).toBe(true);
  });
  it('attendu dans 7 jours ou moins', () => {
    const c = collab({ dueDate: '2026-12-17' });
    expect(needsRelance(c, info(c), today)).toBe(true);
  });
  it('échéance lointaine, sans échéance ou payé : pas de relance', () => {
    const far = collab({ dueDate: '2026-12-18' });
    const none = collab({ dueDate: null });
    const paid = collab({ dueDate: '2026-12-01', payments: [pay('p', '2026-12-01', 8000)] });
    expect(needsRelance(far, info(far), today)).toBe(false);
    expect(needsRelance(none, info(none), today)).toBe(false);
    expect(needsRelance(paid, info(paid), today)).toBe(false);
  });
});

describe('relanceMessage', () => {
  it('reprend le prénom du contact, le reste et l’échéance', () => {
    const c = collab({ contact: 'Sarah Benali, sarah@exemple.ma', dueDate: '2026-12-30' });
    const m = relanceMessage(c, { rest: 5000 });
    expect(m.startsWith('Bonjour Sarah,\n\n')).toBe(true);
    expect(m).toContain('collaboration Belle Peau. Il reste 5 000 DH à régler (échéance du mercredi 30 décembre).');
    expect(m).toContain('Pouvez-vous me confirmer la date du virement ?');
  });
  it('sans contact ni échéance', () => {
    const m = relanceMessage(collab({ contact: '', dueDate: null }), { rest: 800 });
    expect(m.startsWith('Bonjour,\n\n')).toBe(true);
    expect(m).toContain('Il reste 800 DH à régler.');
  });
});

describe('formulaire de paiement', () => {
  it('refuse un montant vide ou nul', () => {
    expect(validatePaymentForm({ ...emptyPaymentForm(today), amount: '' })).toBe('Indique un montant supérieur à 0.');
    expect(validatePaymentForm({ ...emptyPaymentForm(today), amount: '0' })).toBe('Indique un montant supérieur à 0.');
  });
  it('accepte « 2 500,50 » et nettoie la note', () => {
    const f = { amount: '2 500,50', paidOn: '2026-12-09', note: '  Virement ' };
    expect(validatePaymentForm(f)).toBeNull();
    expect(buildPayment(f)).toEqual({ amount: 2500.5, paidOn: '2026-12-09', note: 'Virement' });
  });
  it('message après ajout', () => {
    const c = collab();
    expect(paymentAddedMessage(c, [{ amount: 3000 }], 3000, today)).toBe('Paiement de 3 000 DH ajouté. Reste 5 000 DH');
    expect(paymentAddedMessage(c, [{ amount: 3000 }, { amount: 5000 }], 5000, today)).toBe('Belle Peau est entièrement payée');
  });
  it('historique du plus récent au plus ancien', () => {
    const list = paymentsNewestFirst([pay('a', '2026-11-01', 1), pay('b', '2026-12-01', 2)]);
    expect(list.map((p) => p.id)).toEqual(['b', 'a']);
  });
});

describe('financeSummary', () => {
  const late = collab({ id: 'late', budget: 6000, dueDate: '2026-12-01', payments: [pay('l1', '2026-11-20', 2000)] });
  const partial = collab({ id: 'partial', budget: 8000, dueDate: '2026-12-20', payments: [pay('p1', '2026-12-05', 3000, 'Acompte')] });
  const unpaid = collab({ id: 'unpaid', budget: 4000, dueDate: '2026-12-15' });
  const paid = collab({ id: 'paid', budget: 4500, dueDate: '2026-11-01', payments: [pay('d1', '2026-10-30', 4500)] });
  const s = financeSummary([paid, partial, unpaid, late], today);

  it('totaux : contrats, reçu, en attente, en retard', () => {
    expect(s.total).toBe(22500);
    expect(s.paid).toBe(9500);
    expect(s.late).toBe(4000);
    expect(s.pending).toBe(5000 + 4000);
    expect(s.total).toBe(s.paid + s.pending + s.late);
  });
  it('tri : en retard, puis à recevoir par échéance, puis payées', () => {
    expect(s.rows.map((r) => r.collab.id)).toEqual(['late', 'unpaid', 'partial', 'paid']);
    expect(s.rows[2].percent).toBe(38);
  });
  it('derniers paiements du plus récent au plus ancien', () => {
    expect(s.recent.map((r) => r.payment.id)).toEqual(['p1', 'l1', 'd1']);
  });
  it('8 derniers paiements au plus', () => {
    const many = collab({ payments: Array.from({ length: 10 }, (_, i) => pay(`x${i}`, `2026-11-${10 + i}`, 100)) });
    expect(financeSummary([many], today).recent).toHaveLength(8);
  });
});

describe('dueText', () => {
  it('selon le reste à payer', () => {
    expect(dueText('2026-12-20', 500)).toBe('Avant le 20 déc.');
    expect(dueText('2026-12-20', 0)).toBe('Échéance 20 déc.');
    expect(dueText(null, 500)).toBe('Sans échéance');
  });
});
