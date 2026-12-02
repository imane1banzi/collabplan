import { storyStats } from '../collaboration';
import {
  commitFromInputs,
  complementAddedMessage,
  complementStory,
  parseSeconds,
  rebalance,
  sequences,
  storyAdvice,
  totalSequences,
} from '../stories';
import type { Publication } from '../types';

type S = Pick<Publication, 'id' | 'type' | 'done' | 'plannedSeconds' | 'actualSeconds'>;
const story = (id: string, plannedSeconds: number, done = false, actualSeconds: number | null = null): S => ({
  id,
  type: 'story',
  done,
  plannedSeconds,
  actualSeconds,
});
const reel: S = { id: 'r', type: 'reel', done: false, plannedSeconds: null, actualSeconds: null };

const advice = (commit: number, pubs: S[]) => storyAdvice(storyStats(commit, pubs));

describe('sequences', () => {
  it('arrondi supérieur de la durée ÷ 15 s', () => {
    expect(sequences(story('a', 30))).toBe(2);
    expect(sequences(story('a', 31))).toBe(3);
    expect(sequences(story('a', 0))).toBe(0);
  });
  it('durée réelle si publiée et renseignée', () => {
    expect(sequences(story('a', 30, true, 50))).toBe(4);
    expect(sequences(story('a', 30, false, 50))).toBe(2);
    expect(sequences(story('a', 30, true, null))).toBe(2);
  });
  it('total sur les stories seulement', () => {
    expect(totalSequences([story('a', 30), story('b', 20), reel])).toBe(4);
  });
});

describe('storyAdvice', () => {
  it('sans temps engagé', () => {
    expect(advice(0, [story('a', 15)])).toEqual({
      message: 'Indique le temps engagé pour suivre ce qu’il reste à publier.',
      action: null,
    });
  });
  it('écart nul', () => {
    expect(advice(60, [story('a', 30, true), story('b', 30)]).message).toBe('Ton planning correspond exactement au temps engagé.');
  });
  it('il manque du temps, stories à faire : répartir', () => {
    const a = advice(120, [story('a', 30, true), story('b', 30)]);
    expect(a.message).toBe('Ton planning prévoit 1 min : il manque 1 min pour atteindre le temps engagé.');
    expect(a.action).toEqual({ kind: 'rebalance' });
  });
  it('le planning dépasse, stories à faire : répartir', () => {
    const a = advice(60, [story('a', 45, true, 50), story('b', 30)]);
    expect(a.message).toBe('Ton planning dépasse le temps engagé de 20 s.');
    expect(a.action).toEqual({ kind: 'rebalance' });
  });
  it('temps engagé déjà tout publié, story en plus à venir : bonus, pas de bouton', () => {
    expect(advice(60, [story('a', 30, true), story('b', 30, true), story('c', 15)])).toEqual({
      message: 'Tout le temps engagé est déjà publié. Les stories à venir dépassent le contrat de 15 s : c’est un bonus pour la marque.',
      action: null,
    });
    // Publié au-delà du contrat, story à venir : même message, avec tout le dépassement.
    expect(advice(60, [story('a', 30, true, 45), story('b', 30, true), story('c', 15)]).message).toContain('dépassent le contrat de 30 s');
  });
  it('tout est publié et il manque : ajouter une story', () => {
    const a = advice(120, [story('a', 60, true, 50), story('b', 60, true)]);
    expect(a.message).toBe('Toutes les stories sont publiées, mais il manque 10 s pour atteindre le temps engagé.');
    expect(a.action).toEqual({ kind: 'add', seconds: 10 });
  });
  it('tout est publié et ça dépasse', () => {
    expect(advice(60, [story('a', 30, true, 45), story('b', 30, true)])).toEqual({
      message: 'Tu as publié 15 s de plus que le temps engagé.',
      action: null,
    });
  });
});

describe('rebalance', () => {
  it('répartit engagé − publié entre les stories à faire, par pas de 5 s', () => {
    const pubs = [story('a', 30, true, 40), reel, story('b', 10), story('c', 10), story('d', 10)];
    // 120 − 40 = 80 s pour 3 stories : 25 + 5 au premier reste → [30, 25, 25]
    expect(rebalance(120, pubs)).toEqual([
      { id: 'b', plannedSeconds: 30 },
      { id: 'c', plannedSeconds: 25 },
      { id: 'd', plannedSeconds: 25 },
    ]);
    const after = pubs.map((p) => ({ ...p, plannedSeconds: rebalance(120, pubs).find((x) => x.id === p.id)?.plannedSeconds ?? p.plannedSeconds }));
    expect(storyStats(120, after).gap).toBe(0);
  });
  it('déjà trop publié : les stories à faire passent à 0', () => {
    expect(rebalance(30, [story('a', 30, true, 45), story('b', 15)])).toEqual([{ id: 'b', plannedSeconds: 0 }]);
  });
});

describe('complementStory', () => {
  const c = { brand: 'Belle Peau', startDate: '2026-12-08' };
  it('aujourd’hui à 19 h, étape Complément', () => {
    expect(complementStory(c, 25, '2026-12-10')).toEqual({
      type: 'story',
      scheduledDate: '2026-12-10',
      scheduledTime: '19:00',
      phase: 'Complément',
      idea: 'Story complémentaire pour atteindre le temps engagé avec Belle Peau.',
      plannedSeconds: 25,
      actualSeconds: null,
    });
  });
  it('au début de la campagne si elle n’a pas commencé', () => {
    expect(complementStory(c, 25, '2026-12-01').scheduledDate).toBe('2026-12-08');
  });
  it('message', () => {
    expect(complementAddedMessage(90, '2026-12-10')).toBe('Story de 1 min 30 s ajoutée le 10 déc.');
  });
});

describe('saisie des durées', () => {
  it('parseSeconds', () => {
    expect(parseSeconds('')).toBeNull();
    expect(parseSeconds(' 45 s')).toBe(45);
    expect(parseSeconds('9999')).toBe(3600);
  });
  it('commitFromInputs', () => {
    expect(commitFromInputs('2', '30')).toBe(150);
    expect(commitFromInputs('', '75')).toBe(59);
    expect(commitFromInputs('90', '0')).toBe(3600);
  });
});
