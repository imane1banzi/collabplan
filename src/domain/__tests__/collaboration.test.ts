import {
  caption,
  checklist,
  collabPhase,
  countsText,
  estimateBudget,
  generatePlan,
  joinFr,
  payInfo,
  pickColorIndex,
  splitTime,
  storyStats,
  strategySteps,
  type PlanInput,
} from '../collaboration';
import type { Publication } from '../types';

const base: PlanInput = {
  brand: 'Belle Peau',
  objective: 'ventes',
  startDate: '2026-12-01',
  endDate: '2026-12-12',
  counts: { story: 4, reel: 1, post: 0, tiktok: 0 },
  storyCommitSeconds: 120,
  promoCode: 'BELLE15',
};

describe('collabPhase', () => {
  const c = { startDate: '2026-12-05', endDate: '2026-12-10' };
  it('à venir, en cours, terminée', () => {
    expect(collabPhase(c, '2026-12-04')).toBe('upcoming');
    expect(collabPhase(c, '2026-12-05')).toBe('active');
    expect(collabPhase(c, '2026-12-10')).toBe('active');
    expect(collabPhase(c, '2026-12-11')).toBe('done');
  });
});

describe('splitTime', () => {
  it.each([
    [120, 4, [30, 30, 30, 30]],
    [100, 3, [35, 35, 30]],
    [62, 4, [17, 15, 15, 15]],
    [90, 0, []],
    [7, 2, [7, 0]],
  ])('%i s en %i stories', (total, n, expected) => {
    const r = splitTime(total, n);
    expect(r).toEqual(expected);
    expect(r.reduce((a, b) => a + b, 0)).toBe(n ? total : 0);
  });
});

describe('generatePlan', () => {
  it('place les stories et les vidéos aux positions de la maquette', () => {
    const plan = generatePlan(base);
    expect(plan.map((p) => [p.scheduledDate, p.scheduledTime, p.type, p.phase])).toEqual([
      ['2026-12-01', '19:00', 'story', 'Teasing'],
      ['2026-12-03', '18:30', 'reel', 'Lancement'],
      ['2026-12-04', '20:00', 'story', 'Conversion'],
      ['2026-12-08', '19:30', 'story', 'Preuve'],
      ['2026-12-12', '12:30', 'story', 'Dernière chance'],
    ]);
  });

  it('répartit le temps engagé entre les stories, rien pour les vidéos', () => {
    const plan = generatePlan(base);
    expect(plan.filter((p) => p.type === 'story').map((p) => p.plannedSeconds)).toEqual([30, 30, 30, 30]);
    expect(plan.find((p) => p.type === 'reel')!.plannedSeconds).toBeNull();
  });

  it('15 s par story sans temps engagé', () => {
    const plan = generatePlan({ ...base, storyCommitSeconds: 0 });
    expect(plan.filter((p) => p.type === 'story').every((p) => p.plannedSeconds === 15)).toBe(true);
  });

  it('ordre des vidéos : reels, TikToks, posts ; « Révélation » pour un lancement produit', () => {
    const plan = generatePlan({
      ...base,
      objective: 'lancement',
      counts: { story: 0, reel: 1, post: 1, tiktok: 1 },
    });
    // positions 0.2 (reel), 0.55 (TikTok), 0.8 (post) sur 12 jours → J+2, J+6, J+9
    expect(plan.map((p) => [p.scheduledDate, p.type, p.phase])).toEqual([
      ['2026-12-03', 'reel', 'Révélation'],
      ['2026-12-07', 'tiktok', 'Rappel'],
      ['2026-12-10', 'post', 'Rappel'],
    ]);
    expect(plan.map((p) => p.scheduledTime)).toEqual(['18:30', '20:30', '12:00']);
  });

  it('au-delà de 4 stories : des « Coulisses » à 18 h 00', () => {
    const plan = generatePlan({ ...base, counts: { story: 6, reel: 0, post: 0, tiktok: 0 }, storyCommitSeconds: 0 });
    const coulisses = plan.filter((p) => p.phase === 'Coulisses');
    expect(coulisses).toHaveLength(2);
    expect(coulisses.every((p) => p.scheduledTime === '18:00')).toBe(true);
    // 0.42 × 11 = 4.62 → J+5 ; 0.75 × 11 = 8.25 → J+8
    expect(coulisses.map((p) => p.scheduledDate)).toEqual(['2026-12-06', '2026-12-09']);
  });

  it('campagne d’un seul jour : tout le même jour', () => {
    const plan = generatePlan({ ...base, endDate: base.startDate });
    expect(new Set(plan.map((p) => p.scheduledDate))).toEqual(new Set(['2026-12-01']));
  });

  it('les idées citent la marque et le code promo', () => {
    const plan = generatePlan(base);
    expect(plan.find((p) => p.phase === 'Conversion')!.idea).toContain('avec le code BELLE15');
    expect(plan.find((p) => p.phase === 'Teasing')!.idea).toContain('Belle Peau');
    const noCode = generatePlan({ ...base, promoCode: '' });
    expect(noCode.find((p) => p.phase === 'Dernière chance')!.idea).toBe("Dernier rappel de l'offre Belle Peau en 3 stories, avec le lien.");
  });

  it('toutes les publications démarrent à faire', () => {
    expect(generatePlan(base).every((p) => !p.done && p.publishedAt === null)).toBe(true);
  });
});

describe('strategySteps', () => {
  it('regroupe par étape dans l’ordre chronologique', () => {
    const steps = strategySteps(generatePlan({ ...base, counts: { story: 4, reel: 2, post: 0, tiktok: 0 } }));
    expect(steps.map((s) => [s.name, s.items.length])).toEqual([
      ['Teasing', 1],
      ['Lancement', 1],
      ['Conversion', 1],
      ['Rappel', 1],
      ['Preuve', 1],
      ['Dernière chance', 1],
    ]);
  });
});

describe('checklist', () => {
  it('ajoute code, lien et validation seulement s’ils existent', () => {
    expect(checklist({ promoCode: '', link: '', needsValidation: false }).map(([k]) => k)).toEqual([
      'mention',
      'stats',
      'invoice',
      'report',
    ]);
    expect(checklist({ promoCode: 'X', link: 'a.ma', needsValidation: true }).map(([k]) => k)).toEqual([
      'mention',
      'code',
      'link',
      'valid',
      'stats',
      'invoice',
      'report',
    ]);
  });
});

describe('caption', () => {
  it('assemble les lignes non vides', () => {
    expect(caption({ brand: 'Café Atlas', promoCode: 'ATLAS10', link: '', hashtags: '#café' })).toBe(
      'Collaboration commerciale avec Café Atlas\nCode promo : ATLAS10\n#café',
    );
  });
});

describe('payInfo', () => {
  const today = '2026-12-01';
  it('payé quand tout est réglé', () => {
    expect(payInfo({ budget: 4500, dueDate: '2026-11-01' }, [{ amount: 2000 }, { amount: 2500 }], today)).toEqual({
      paid: 4500,
      rest: 0,
      status: 'paid',
    });
  });
  it('en retard si la date limite est passée', () => {
    expect(payInfo({ budget: 6000, dueDate: '2026-11-30' }, [{ amount: 2000 }], today).status).toBe('late');
  });
  it('partiellement payé, puis non payé', () => {
    expect(payInfo({ budget: 8000, dueDate: '2026-12-01' }, [{ amount: 3000 }], today)).toEqual({
      paid: 3000,
      rest: 5000,
      status: 'partial',
    });
    expect(payInfo({ budget: 8000, dueDate: null }, [], today).status).toBe('unpaid');
  });
  it('budget nul : jamais « Payé »', () => {
    expect(payInfo({ budget: 0, dueDate: null }, [], today).status).toBe('unpaid');
  });
});

describe('storyStats', () => {
  const st = (done: boolean, planned: number, actual: number | null = null) =>
    ({ type: 'story', done, plannedSeconds: planned, actualSeconds: actual }) as Pick<
      Publication,
      'type' | 'done' | 'plannedSeconds' | 'actualSeconds'
    >;

  it('publié = durées réelles des stories faites, sinon prévues', () => {
    const s = storyStats(90, [st(true, 30, 35), st(true, 30), st(false, 30)]);
    expect(s).toMatchObject({ commit: 90, published: 65, plannedLeft: 30, remaining: 25, gap: -5, count: 3, doneCount: 2 });
  });
  it('ignore les vidéos et vaut 0 d’écart sans temps engagé', () => {
    const s = storyStats(0, [st(true, 15), { type: 'reel', done: true, plannedSeconds: null, actualSeconds: null }]);
    expect(s).toMatchObject({ commit: 0, published: 15, gap: 0, count: 1 });
  });
});

describe('estimateBudget', () => {
  it('multiplie les quantités par les tarifs', () => {
    expect(estimateBudget({ story: 3, reel: 1, post: 0, tiktok: 2 }, { story: 800, reel: 3000, post: 2000, tiktok: 2500 })).toBe(10400);
  });
});

describe('pickColorIndex', () => {
  it('prend la première couleur libre, sinon tour à tour', () => {
    expect(pickColorIndex([], 0)).toBe(0);
    expect(pickColorIndex([0, 1, 3], 3)).toBe(2);
    expect(pickColorIndex([0, 1, 2, 3, 4, 5], 7)).toBe(1);
  });
});

describe('textes', () => {
  it('joinFr', () => {
    expect(joinFr(['Instagram'])).toBe('Instagram');
    expect(joinFr(['TikTok', 'Instagram', 'Facebook'])).toBe('TikTok, Instagram et Facebook');
  });
  it('countsText', () => {
    expect(countsText({ counts: { story: 3, reel: 1, post: 0, tiktok: 2 }, storyCommitSeconds: 90 })).toBe(
      '3 stories (1 min 30 s au total), 1 reel, 2 TikToks',
    );
  });
});
