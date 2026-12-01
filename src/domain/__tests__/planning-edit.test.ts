import { buildCollabUpdate, collabToForm, validateCollabEdit } from '../collaboration-form';
import { emptyChecks } from '../collaboration';
import { buildEvent, emptyEventForm, eventAlertAt, eventEntries, eventLabel, eventsOn, eventToForm, validateEventForm } from '../events';
import { planNotifications } from '../notifications';
import {
  buildPubFields,
  changePubType,
  countPublications,
  emptyPubForm,
  outsideCampaign,
  pubToForm,
  shiftPublications,
  validatePubForm,
} from '../publication-form';
import { parseTime } from '../time';
import type { AgendaEvent, Collaboration, Publication } from '../types';

describe('parseTime', () => {
  it.each([
    ['19:00', '19:00'],
    ['19h', '19:00'],
    ['19 h 30', '19:30'],
    ['19h30', '19:30'],
    ['9', '09:00'],
    ['0930', '09:30'],
    ['930', '09:30'],
    ['9.15', '09:15'],
  ])('%s → %s', (input, out) => expect(parseTime(input)).toBe(out));
  it.each(['', '24:00', '19:60', 'midi', '19:5'])('%s → null', (input) => expect(parseTime(input)).toBeNull());
});

const story: Publication = {
  id: 'p1',
  type: 'story',
  scheduledDate: '2026-12-04',
  scheduledTime: '19:00',
  phase: 'Teasing',
  idea: 'Déballage',
  done: true,
  publishedAt: 1,
  plannedSeconds: 30,
  actualSeconds: 35,
  views: null,
  interactions: null,
  clicks: null,
};

describe('formulaire de publication', () => {
  it('valide la collaboration, la date, l’heure et la durée', () => {
    const f = emptyPubForm('2026-12-05', 'c1');
    expect(validatePubForm(f)).toBeNull();
    expect(validatePubForm({ ...f, collabId: null })).toBe('Choisis la collaboration.');
    expect(validatePubForm({ ...f, time: '25h' })).toBe('Indique une heure valide, par exemple 19:00 ou 19 h 30.');
    expect(validatePubForm({ ...f, seconds: '0' })).toBe('Indique la durée de la story en secondes.');
    expect(validatePubForm({ ...f, type: 'reel', seconds: '0' })).toBeNull();
  });

  it('changer de type remet l’heure par défaut seulement si elle n’a pas été modifiée', () => {
    const f = emptyPubForm('2026-12-05', 'c1');
    expect(changePubType(f, 'reel').time).toBe('18:30');
    expect(changePubType({ ...f, time: '21h' }, 'reel').time).toBe('21h');
  });

  it('modifie une story en gardant sa durée réelle, la perd en passant en reel', () => {
    const f = pubToForm(story, 'c1');
    expect(buildPubFields({ ...f, time: '20h', seconds: '45' }, story)).toEqual({
      type: 'story',
      scheduledDate: '2026-12-04',
      scheduledTime: '20:00',
      phase: 'Teasing',
      idea: 'Déballage',
      plannedSeconds: 45,
      actualSeconds: 35,
    });
    expect(buildPubFields({ ...f, type: 'reel' }, story)).toMatchObject({ plannedSeconds: null, actualSeconds: null });
    expect(buildPubFields({ ...f, phase: '  ' }, story).phase).toBe('Complément');
  });

  it('recompte les contenus et décale seulement les publications à faire', () => {
    expect(countPublications([{ type: 'story' }, { type: 'story' }, { type: 'reel' }])).toEqual({ story: 2, reel: 1, post: 0, tiktok: 0 });
    const pubs = [
      { id: 'a', done: true, scheduledDate: '2026-12-04' },
      { id: 'b', done: false, scheduledDate: '2026-12-30' },
    ];
    expect(shiftPublications(pubs, 3)).toEqual([{ id: 'b', scheduledDate: '2027-01-02' }]);
  });

  it('signale une date hors campagne', () => {
    const c = { startDate: '2026-12-04', endDate: '2026-12-15' };
    expect(outsideCampaign('2026-12-03', c)).toBe(true);
    expect(outsideCampaign('2026-12-15', c)).toBe(false);
  });
});

const ev = (over: Partial<AgendaEvent> = {}): AgendaEvent => ({
  id: 'e1',
  title: 'FitLab',
  category: 'tournage',
  date: '2026-12-12',
  time: '14:00',
  note: '',
  collabId: null,
  remind: '1h',
  createdAt: 0,
  ...over,
});

describe('événements', () => {
  it('formulaire : titre obligatoire, heure valide sauf journée entière', () => {
    const f = emptyEventForm('2026-12-12');
    expect(validateEventForm(f)).toBe("Donne un titre à l'événement.");
    expect(validateEventForm({ ...f, title: 'Tournage', time: 'abc' })).toBe('Indique une heure valide, par exemple 10:00 ou 14 h 30.');
    expect(validateEventForm({ ...f, title: 'Tournage', time: 'abc', allDay: true })).toBeNull();
  });

  it('journée entière : pas d’heure, « 1 h avant » devient « à l’heure »', () => {
    expect(buildEvent({ ...emptyEventForm('2026-12-12'), title: ' Salon ', allDay: true })).toMatchObject({
      title: 'Salon',
      time: null,
      remind: 'at',
    });
    expect(eventToForm(ev({ time: null })).allDay).toBe(true);
  });

  it('tri du jour, libellé et rappels de liste', () => {
    const list = [ev({ id: 'b', time: '16:00' }), ev({ id: 'a', time: null }), ev({ id: 'c', date: '2026-12-13' })];
    expect(eventsOn(list, '2026-12-12').map((e) => e.id)).toEqual(['a', 'b']);
    expect(eventLabel(ev())).toBe('Tournage : FitLab');
    expect(eventLabel(ev({ category: 'autre', title: 'Dentiste' }))).toBe('Dentiste');
    const entries = eventEntries([ev({ collabId: 'c9' })], '2026-12-12', '2026-12-12', [{ id: 'c9', colorIndex: 3 }]);
    expect(entries[0]).toMatchObject({ kind: 'event', time: '14:00', colorIndex: 3, collabId: 'c9', eventId: 'e1' });
  });

  it('moment du rappel', () => {
    expect(eventAlertAt(ev())).toEqual(new Date(2026, 11, 12, 13, 0));
    expect(eventAlertAt(ev({ remind: 'at' }))).toEqual(new Date(2026, 11, 12, 14, 0));
    expect(eventAlertAt(ev({ remind: '1d' }))).toEqual(new Date(2026, 11, 11, 14, 0));
    expect(eventAlertAt(ev({ time: null, remind: 'at' }))).toEqual(new Date(2026, 11, 12, 9, 0));
    expect(eventAlertAt(ev({ remind: 'none' }))).toBeNull();
  });

  it('les événements entrent dans les notifications', () => {
    const plan = planNotifications([], new Date(2026, 11, 10, 12, 0), [ev(), ev({ id: 'x', remind: 'none' }), ev({ id: 'y', date: '2027-02-01' })]);
    expect(plan).toEqual([{ at: new Date(2026, 11, 12, 13, 0), title: 'Agenda', body: 'Tournage : FitLab, 14 h 00', collabId: undefined }]);
  });
});

describe('modification de la fiche', () => {
  const c: Collaboration = {
    id: 'c1',
    brand: 'Belle Peau',
    category: 'Cosmétiques',
    colorIndex: 0,
    platforms: ['instagram'],
    objective: 'ventes',
    startDate: '2026-12-04',
    endDate: '2026-12-15',
    counts: { story: 0, reel: 1, post: 0, tiktok: 0 },
    storyCommitSeconds: 90,
    promoCode: 'BELLE15',
    link: '',
    hashtags: '',
    needsValidation: true,
    budget: 8000,
    dueDate: null,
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
  };

  it('aller-retour fiche → formulaire → mise à jour', () => {
    const f = collabToForm(c);
    expect([f.storyMinutes, f.storySeconds, f.budget]).toEqual(['1', '30', '8000']);
    expect(validateCollabEdit(f)).toBeNull(); // pas de story : accepté quand même
    expect(buildCollabUpdate({ ...f, brand: ' Belle Peau Maroc ', promoCode: 'new20' }, true)).toMatchObject({
      brand: 'Belle Peau Maroc',
      promoCode: 'NEW20',
      storyCommitSeconds: 90,
      budget: 8000,
    });
    expect(buildCollabUpdate(f, false).storyCommitSeconds).toBe(0);
  });
});
