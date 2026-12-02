import { emptyChecks } from '../collaboration';
import { escapeHtml, invoiceHtml, reportHtml } from '../documents';
import { invoiceCalc, invoiceDetail, invoiceText, missingBillingInfo, nextInvoiceNumber } from '../invoice';
import { formatK, formatNumber, formatPercent, parseStat, reportData, reportText } from '../report';
import { defaultProfile, type CollabWithItems, type Profile, type Publication } from '../types';

function pub(p: Partial<Publication> & Pick<Publication, 'id' | 'type' | 'scheduledDate'>): Publication {
  return {
    scheduledTime: '19:00',
    phase: 'Lancement',
    idea: '',
    done: true,
    publishedAt: null,
    plannedSeconds: p.type === 'story' ? 30 : null,
    actualSeconds: null,
    views: null,
    interactions: null,
    clicks: null,
    ...p,
  };
}

function collab(over: Partial<CollabWithItems> = {}): CollabWithItems {
  return {
    id: 'c1',
    brand: 'Belle Peau',
    category: 'Cosmétiques',
    colorIndex: 0,
    platforms: ['instagram', 'tiktok'],
    objective: 'ventes',
    startDate: '2026-12-08',
    endDate: '2026-12-20',
    counts: { story: 2, reel: 1, post: 0, tiktok: 0 },
    storyCommitSeconds: 60,
    promoCode: 'BELLE15',
    link: '',
    hashtags: '',
    needsValidation: false,
    budget: 8000,
    dueDate: '2026-12-30',
    contact: 'Sarah Benali',
    notes: '',
    checks: emptyChecks(),
    codeUses: 42,
    invoiceNo: 'FAC-2026-003',
    invoiceDate: '2026-12-21',
    invoiceSentAt: null,
    vat: false,
    reportSentAt: null,
    createdAt: 0,
    publications: [
      pub({ id: 's1', type: 'story', scheduledDate: '2026-12-08', views: 3000, interactions: 120, clicks: 40 }),
      pub({ id: 'r1', type: 'reel', scheduledDate: '2026-12-12', views: 9000, interactions: 480, clicks: 60 }),
      pub({ id: 's2', type: 'story', scheduledDate: '2026-12-15', done: false }),
    ],
    payments: [{ id: 'p1', paidOn: '2026-12-01', amount: 3000, note: 'Acompte' }],
    ...over,
  };
}

function profile(over: Partial<Profile> = {}): Profile {
  return {
    ...defaultProfile('contact@exemple.ma', 'Nora'),
    legalName: 'Nora Studio',
    address: '12 rue Exemple, Casablanca',
    ice: '000000000000000',
    rib: '000 000 0000000000000000 00',
    phone: '06 00 00 00 00',
    ...over,
  };
}

describe('formats', () => {
  it('nombres, milliers, pourcentages', () => {
    expect(formatNumber(1234567)).toBe('1 234 567');
    expect(formatK(950)).toBe('950');
    expect(formatK(12400)).toBe('12,4 k');
    expect(formatK(3000)).toBe('3 k');
    expect(formatK(1234567)).toBe('1 234,6 k');
    expect(formatPercent(4.2333)).toBe('4,2 %');
  });
  it('saisie d’une statistique', () => {
    expect(parseStat('')).toBeNull();
    expect(parseStat('12 400')).toBe(12400);
  });
});

describe('reportData', () => {
  it('sommes sur les publications faites, engagement, coût pour 1 000 vues, meilleure', () => {
    const r = reportData(collab());
    expect(r.done.map((p) => p.id)).toEqual(['s1', 'r1']);
    expect(r).toMatchObject({ views: 12000, interactions: 600, clicks: 100, engagement: 5 });
    expect(r.cpm).toBeCloseTo(666.67, 2);
    expect(r.best?.id).toBe('r1');
  });
  it('sans vues : pas de division par zéro, pas de meilleure', () => {
    const r = reportData(collab({ publications: [pub({ id: 'a', type: 'post', scheduledDate: '2026-12-09' })] }));
    expect(r).toMatchObject({ views: 0, engagement: 0, cpm: 0, best: null });
  });
  it('égalité : la première publication gagne', () => {
    const r = reportData(
      collab({
        publications: [
          pub({ id: 'a', type: 'post', scheduledDate: '2026-12-09', views: 100 }),
          pub({ id: 'b', type: 'post', scheduledDate: '2026-12-10', views: 100 }),
        ],
      }),
    );
    expect(r.best?.id).toBe('a');
  });
});

describe('reportText', () => {
  it('reprend tous les chiffres', () => {
    expect(reportText(collab(), 'Nora').split('\n')).toEqual([
      'Bilan de la campagne Belle Peau',
      'Du 8 déc. au 20 déc., sur Instagram et TikTok',
      '',
      'Publications : 2 sur 3 (1 story, 1 reel)',
      'Vues totales : 12 000',
      "Interactions : 600 (taux d'engagement 5,0 %)",
      'Clics sur le lien : 100',
      'Temps de story publié : 30 s sur 1 min engagées',
      'Utilisations du code BELLE15 : 42',
      'Coût pour 1 000 vues : 667 DH',
      'Meilleure publication : Reel du 12 déc. (9 000 vues)',
      '',
      'Merci pour votre confiance, au plaisir de travailler à nouveau ensemble !',
      'Nora',
    ]);
  });
  it('sans code, sans temps de story, sans vues', () => {
    const t = reportText(collab({ promoCode: '', storyCommitSeconds: 0, publications: [] }), '');
    expect(t).not.toContain('code');
    expect(t).not.toContain('Temps de story');
    expect(t).not.toContain('Coût');
    expect(t).toContain('Publications : 0 sur 0\n');
  });
});

describe('numéro de facture', () => {
  it('séquentiel dans l’année', () => {
    expect(nextInvoiceNumber({ year: 2026, last: 2 }, 2026)).toEqual({ invoiceNo: 'FAC-2026-003', counter: { year: 2026, last: 3 } });
  });
  it('repart à 1 chaque année', () => {
    expect(nextInvoiceNumber({ year: 2026, last: 41 }, 2027).invoiceNo).toBe('FAC-2027-001');
    expect(nextInvoiceNumber(undefined, 2026).invoiceNo).toBe('FAC-2026-001');
  });
});

describe('invoiceCalc', () => {
  it('sans TVA', () => {
    expect(invoiceCalc({ budget: 8000, vat: false }, [{ amount: 3000 }])).toEqual({ ht: 8000, tva: 0, ttc: 8000, paid: 3000, rest: 5000 });
  });
  it('avec TVA 20 %, arrondie au dirham', () => {
    expect(invoiceCalc({ budget: 7499, vat: true }, [])).toEqual({ ht: 7499, tva: 1500, ttc: 8999, paid: 0, rest: 8999 });
  });
  it('reste jamais négatif', () => {
    expect(invoiceCalc({ budget: 1000, vat: false }, [{ amount: 1500 }]).rest).toBe(0);
  });
});

describe('facture', () => {
  it('désignation', () => {
    expect(invoiceDetail(collab())).toBe('2 stories (1 min au total), 1 reel sur Instagram et TikTok, du 8 déc. au 20 déc.');
  });
  it('texte sans TVA', () => {
    expect(invoiceText(collab(), profile()).split('\n')).toEqual([
      'FACTURE N° FAC-2026-003',
      'Date : 21/12/2026, échéance : 30/12/2026',
      '',
      'Émetteur : Nora Studio, 12 rue Exemple, Casablanca, ICE 000000000000000, contact@exemple.ma, 06 00 00 00 00',
      'Client : Belle Peau, Sarah Benali',
      '',
      "Campagne d'influence Belle Peau : 2 stories (1 min au total), 1 reel sur Instagram et TikTok, du 8 déc. au 20 déc.",
      '',
      'Total HT : 8 000 DH',
      'TVA non applicable',
      'Déjà réglé : 3 000 DH',
      'Reste à payer : 5 000 DH',
      '',
      'Paiement par virement. RIB : 000 000 0000000000000000 00',
    ]);
  });
  it('texte avec TVA', () => {
    const t = invoiceText(collab({ vat: true }), profile());
    expect(t).toContain('TVA 20 % : 1 600 DH\nTotal TTC : 9 600 DH\nDéjà réglé : 3 000 DH\nReste à payer : 6 600 DH');
  });
  it('informations de facturation manquantes', () => {
    expect(missingBillingInfo(profile())).toEqual([]);
    expect(missingBillingInfo(profile({ legalName: '', name: '', ice: ' ', rib: '' }))).toEqual(['raison sociale', 'ICE', 'RIB']);
    // Sans raison sociale, le nom suffit.
    expect(missingBillingInfo(profile({ legalName: '' }))).toEqual([]);
  });
});

describe('PDF (HTML)', () => {
  it('échappe le texte saisi', () => {
    expect(escapeHtml(`<b>"A&B"</b>'`)).toBe('&lt;b&gt;&quot;A&amp;B&quot;&lt;/b&gt;&#39;');
    const html = invoiceHtml(collab({ brand: 'A<script>' }), profile());
    expect(html).not.toContain('A<script>');
    expect(html).toContain('A&lt;script&gt;');
  });
  it('facture : numéro, totaux et mention TVA', () => {
    const html = invoiceHtml(collab(), profile());
    expect(html).toContain('N° FAC-2026-003');
    expect(html).toContain('Reste à payer</dt><dd class="grand">5 000 DH');
    expect(html).toContain("TVA non applicable selon le statut de l'émetteur.");
    expect(invoiceHtml(collab({ vat: true }), profile())).toContain('<dt>Total TTC</dt><dd>9 600 DH</dd>');
  });
  it('rapport : chiffres et tableau', () => {
    const html = reportHtml(collab(), 'Nora');
    expect(html).toContain('Bilan de la campagne Belle Peau');
    expect(html).toContain('<dd>12 k</dd>');
    expect(html).toContain('Reel du 12 déc.');
  });
});
