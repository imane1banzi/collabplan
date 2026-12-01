import { emptyChecks } from '../collaboration';
import { MAX_SCHEDULED, planNotifications, reminderDate } from '../notifications';
import { groupByDate, moneySummary, publicationsOn, reminders, ringCollabs, storyOverview, todayHeadline } from '../reminders';
import type { CollabWithItems, Publication } from '../types';

const today = '2026-12-10';

function pub(p: Partial<Publication> & Pick<Publication, 'id' | 'type' | 'scheduledDate'>): Publication {
  return {
    scheduledTime: p.type === 'story' ? '19:00' : '18:30',
    phase: 'Lancement',
    idea: '',
    done: false,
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
    platforms: ['instagram'],
    objective: 'ventes',
    startDate: '2026-12-08',
    endDate: '2026-12-20',
    counts: { story: 1, reel: 1, post: 0, tiktok: 0 },
    storyCommitSeconds: 30,
    promoCode: '',
    link: '',
    hashtags: '',
    needsValidation: true,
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

describe('reminders', () => {
  it('vidéo à faire : préparer J-2, valider J-1, publier le jour J', () => {
    const c = collab({ publications: [pub({ id: 'r', type: 'reel', scheduledDate: '2026-12-14' })] });
    const r = reminders([c], today, '2026-12-31', today);
    expect(r.map((x) => [x.date, x.time, x.kind])).toEqual([
      ['2026-12-12', '10:00', 'prep'],
      ['2026-12-13', '11:00', 'valid'],
      ['2026-12-14', '18:30', 'pub'],
      ['2026-12-30', '09:00', 'pay'],
    ]);
    expect(r[1].text).toBe('Envoyer à Belle Peau pour validation : Reel du 14 déc.');
    expect(r[3].text).toBe('Paiement attendu de Belle Peau : 8 000 DH');
  });

  it('pas de validation sans demande de la marque, ni pour les stories', () => {
    const c = collab({
      needsValidation: false,
      publications: [pub({ id: 'r', type: 'reel', scheduledDate: '2026-12-14' }), pub({ id: 's', type: 'story', scheduledDate: '2026-12-15' })],
    });
    expect(reminders([c], today, '2026-12-20', today).map((x) => x.kind)).toEqual(['prep', 'pub', 'pub']);
  });

  it('story : publier avec sa durée', () => {
    const c = collab({ publications: [pub({ id: 's', type: 'story', scheduledDate: '2026-12-11', plannedSeconds: 90 })] });
    expect(reminders([c], today, '2026-12-11', today)[0].text).toBe('Publier : Story Belle Peau (1 min 30 s)');
  });

  it('publication faite : noter les stats à J+3', () => {
    const c = collab({ publications: [pub({ id: 's', type: 'story', scheduledDate: '2026-12-08', done: true })] });
    const r = reminders([c], today, '2026-12-20', today);
    expect(r[0]).toMatchObject({ date: '2026-12-11', time: '10:00', kind: 'stats', text: 'Noter les stats : Story Belle Peau du 8 déc.' });
  });

  it('rapport : fin + 2 jours, ou aujourd’hui si c’est passé', () => {
    const done = [pub({ id: 's', type: 'story', scheduledDate: '2026-12-01', done: true })];
    const later = reminders([collab({ endDate: '2026-12-12', publications: done })], today, '2026-12-31', today);
    expect(later.find((x) => x.kind === 'report')!.date).toBe('2026-12-14');
    const past = reminders([collab({ endDate: '2026-12-01', publications: done })], today, '2026-12-31', today);
    expect(past.find((x) => x.kind === 'report')!.date).toBe(today);
    const sent = reminders([collab({ endDate: '2026-12-01', publications: done, checks: { ...emptyChecks(), report: true } })], today, '2026-12-31', today);
    expect(sent.some((x) => x.kind === 'report')).toBe(false);
  });

  it('paiement en retard : relance aujourd’hui, ou chaque jour avec repeatLate', () => {
    const c = collab({ dueDate: '2026-12-05', payments: [{ id: 'p', paidOn: '2026-12-01', amount: 3000, note: '' }] });
    const r = reminders([c], today, '2026-12-12', today);
    expect(r).toEqual([expect.objectContaining({ date: today, kind: 'late', text: 'Relancer Belle Peau : 5 000 DH en retard depuis le 5 déc.' })]);
    expect(reminders([c], today, '2026-12-12', today, { repeatLate: true }).map((x) => x.date)).toEqual(['2026-12-10', '2026-12-11', '2026-12-12']);
  });

  it('rien pour une collaboration payée', () => {
    const c = collab({ payments: [{ id: 'p', paidOn: '2026-12-01', amount: 8000, note: '' }] });
    expect(reminders([c], today, '2026-12-31', today)).toEqual([]);
  });

  it('filtre la période et groupe par jour', () => {
    const c = collab({
      publications: [pub({ id: 'a', type: 'story', scheduledDate: '2026-12-11' }), pub({ id: 'b', type: 'story', scheduledDate: '2026-12-11', scheduledTime: '12:30' })],
    });
    const r = reminders([c], '2026-12-11', '2026-12-11', today);
    expect(r.map((x) => x.time)).toEqual(['12:30', '19:00']);
    expect(groupByDate(r).map(([d, l]) => [d, l.length])).toEqual([['2026-12-11', 2]]);
  });
});

describe('écran Aujourd’hui', () => {
  const pubs = [
    pub({ id: 'a', type: 'story', scheduledDate: today, scheduledTime: '20:00' }),
    pub({ id: 'b', type: 'reel', scheduledDate: today, done: true }),
  ];

  it('publications du jour triées et titre', () => {
    const items = publicationsOn([collab({ publications: pubs })], today);
    expect(items.map((x) => x.pub.id)).toEqual(['b', 'a']);
    expect(todayHeadline(items)).toBe("1 publication à faire aujourd'hui");
    expect(todayHeadline([])).toBe("Rien à publier aujourd'hui");
    expect(todayHeadline(items.filter((x) => x.pub.done))).toBe("Tout est publié pour aujourd'hui");
  });

  it('anneaux : en cours et à venir seulement', () => {
    const list = [collab({ id: 'done', startDate: '2026-11-01', endDate: '2026-11-20' }), collab({ id: 'up', startDate: '2026-12-15' }), collab({ id: 'act' })];
    expect(ringCollabs(list, today).map((c) => c.id)).toEqual(['act', 'up']);
  });

  it('argent : reçu ce mois-ci, en attente, en retard', () => {
    const m = moneySummary(
      [
        collab({ id: 'a', payments: [{ id: '1', paidOn: '2026-12-02', amount: 3000, note: '' }, { id: '2', paidOn: '2026-11-28', amount: 1000, note: '' }] }),
        collab({ id: 'b', budget: 6000, dueDate: '2026-12-01' }),
      ],
      today,
    );
    expect(m).toMatchObject({ receivedThisMonth: 3000, pending: 4000, late: 6000 });
    expect(m.toReceive.map((x) => [x.collab.id, x.status])).toEqual([
      ['b', 'late'],
      ['a', 'partial'],
    ]);
  });

  it('temps de story : cache les collaborations terminées sans reste', () => {
    const finished = collab({
      id: 'f',
      startDate: '2026-11-01',
      endDate: '2026-11-05',
      publications: [pub({ id: 's', type: 'story', scheduledDate: '2026-11-02', done: true })],
    });
    const owing = collab({ ...finished, id: 'o', storyCommitSeconds: 60 });
    expect(storyOverview([finished, owing], today).map((x) => x.collab.id)).toEqual(['o']);
  });
});

describe('planNotifications', () => {
  it('ne garde que le futur, dans l’ordre', () => {
    const c = collab({
      dueDate: '2026-12-20', // dans la fenêtre de 14 jours
      publications: [
        pub({ id: 'a', type: 'story', scheduledDate: today, scheduledTime: '08:00' }),
        pub({ id: 'b', type: 'story', scheduledDate: today, scheduledTime: '19:00' }),
      ],
    });
    const now = new Date(2026, 11, 10, 12, 0);
    const plan = planNotifications([c], now);
    expect(plan.map((n) => n.body)).toEqual(['Publier : Story Belle Peau (30 s)', 'Paiement attendu de Belle Peau : 8 000 DH']);
    expect(plan[0]).toMatchObject({ title: 'À publier', collabId: 'c1' });
    expect(plan[0].at).toEqual(new Date(2026, 11, 10, 19, 0));
  });

  it('plafonne le nombre de notifications', () => {
    const publications = Array.from({ length: 80 }, (_, i) => pub({ id: `s${i}`, type: 'story', scheduledDate: '2026-12-12' }));
    expect(planNotifications([collab({ publications })], new Date(2026, 11, 10, 12, 0))).toHaveLength(MAX_SCHEDULED);
  });

  it('reminderDate', () => {
    expect(reminderDate({ date: '2026-12-10', time: '09:30' })).toEqual(new Date(2026, 11, 10, 9, 30));
  });
});
