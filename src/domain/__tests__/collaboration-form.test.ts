import { buildCollaboration, emptyCollabForm, formStoryCommit, parseCount, parseMoney, validateCollabForm } from '../collaboration-form';

const today = '2026-12-01';
const valid = () => ({ ...emptyCollabForm(today), brand: 'Noor Skincare' });

describe('emptyCollabForm', () => {
  it('reprend les valeurs par défaut de la maquette', () => {
    const f = emptyCollabForm(today);
    expect([f.startDate, f.endDate, f.dueDate]).toEqual(['2026-12-04', '2026-12-15', '2026-12-31']);
    expect(f.counts).toEqual({ story: '3', reel: '1', post: '0', tiktok: '0' });
    expect(f.platforms).toEqual(['instagram']);
  });
});

describe('validateCollabForm', () => {
  it('accepte un formulaire complet', () => {
    expect(validateCollabForm(valid())).toBeNull();
  });
  it.each([
    [{ brand: '  ' }, 'Indique le nom de la marque.'],
    [{ startDate: '' }, 'Choisis une date de début et une date de fin.'],
    [{ endDate: '2026-12-02', startDate: '2026-12-03' }, 'La date de fin doit être après la date de début.'],
    [{ counts: { story: '0', reel: '', post: '0', tiktok: '0' } }, 'Ajoute au moins un contenu à publier (story, reel, post ou TikTok).'],
    [{ platforms: [] }, 'Choisis au moins une plateforme.'],
  ])('%j → message', (patch, msg) => {
    expect(validateCollabForm({ ...valid(), ...patch })).toBe(msg);
  });
  it('accepte une campagne d’un seul jour', () => {
    expect(validateCollabForm({ ...valid(), startDate: '2026-12-03', endDate: '2026-12-03' })).toBeNull();
  });
});

describe('saisies numériques', () => {
  it('parseCount borne entre 0 et 20', () => {
    expect(parseCount('3')).toBe(3);
    expect(parseCount('')).toBe(0);
    expect(parseCount('45')).toBe(20);
    expect(parseCount('-2')).toBe(2);
  });
  it('parseMoney lit les montants à la française', () => {
    expect(parseMoney('7 500')).toBe(7500);
    expect(parseMoney('7500,5')).toBe(7500.5);
    expect(parseMoney('abc')).toBe(0);
  });
  it('temps de story : minutes + secondes, 0 sans story, plafonné à 1 h', () => {
    expect(formStoryCommit({ counts: { story: '3', reel: '0', post: '0', tiktok: '0' }, storyMinutes: '1', storySeconds: '30' })).toBe(90);
    expect(formStoryCommit({ counts: { story: '0', reel: '1', post: '0', tiktok: '0' }, storyMinutes: '2', storySeconds: '0' })).toBe(0);
    expect(formStoryCommit({ counts: { story: '1', reel: '0', post: '0', tiktok: '0' }, storyMinutes: '60', storySeconds: '59' })).toBe(3600);
  });
});

describe('buildCollaboration', () => {
  const ctx = { today, usedColors: [0], count: 1, vatDefault: true, now: 1 };

  it('crée la collaboration, son planning et le paiement déjà reçu', () => {
    const r = buildCollaboration({ ...valid(), promoCode: ' noor15 ', budget: '7 500', paid: '2000' }, ctx);
    expect(r.collaboration).toMatchObject({
      brand: 'Noor Skincare',
      colorIndex: 1,
      promoCode: 'NOOR15',
      budget: 7500,
      storyCommitSeconds: 120,
      counts: { story: 3, reel: 1, post: 0, tiktok: 0 },
      vat: true,
      dueDate: '2026-12-31',
    });
    expect(r.publications).toHaveLength(4);
    expect(r.initialPayment).toEqual({ paidOn: today, amount: 2000, note: 'Déjà reçu' });
  });

  it('ne crée pas de paiement à 0 et plafonne au budget', () => {
    expect(buildCollaboration(valid(), ctx).initialPayment).toBeNull();
    expect(buildCollaboration({ ...valid(), budget: '1000', paid: '1500' }, ctx).initialPayment!.amount).toBe(1000);
  });
});
