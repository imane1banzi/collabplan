import {
  activeNetworks,
  formatCompact,
  formatInt,
  formToProfileUpdate,
  initials,
  normalizeProfile,
  parseDecimal,
  profileToForm,
  totalFollowers,
  validateProfileForm,
} from '../profile';
import { defaultProfile } from '../types';

describe('parseDecimal', () => {
  it.each([
    ['48 200', 48200],
    ['4,1', 4.1],
    ['4.1', 4.1],
    ['', 0],
    ['abc', 0],
    ['-5', 0],
    ['1 000', 1000],
  ])('%p → %p', (input, expected) => expect(parseDecimal(input)).toBe(expected));
});

describe('formats', () => {
  it('formatInt', () => expect(formatInt(48200)).toBe('48 200'));
  it('formatCompact comme la maquette', () => {
    expect(formatCompact(48200)).toBe('48,2 k');
    expect(formatCompact(31500)).toBe('31,5 k');
    expect(formatCompact(12000)).toBe('12 k');
    expect(formatCompact(950)).toBe('950');
    expect(formatCompact(1250000)).toBe('1 250 k');
  });
  it('initials', () => {
    expect(initials('Salma Idrissi')).toBe('SI');
    expect(initials('  sara ')).toBe('S');
    expect(initials('')).toBe('');
  });
});

describe('réseaux', () => {
  const p = defaultProfile('a@b.ma');
  p.networks.instagram.followers = 48200;
  p.networks.tiktok.followers = 31500;
  it('totalFollowers additionne les 4 réseaux', () => expect(totalFollowers(p)).toBe(79700));
  it('activeNetworks garde l’ordre et ignore les réseaux à 0', () =>
    expect(activeNetworks(p)).toEqual(['instagram', 'tiktok']));
});

describe('normalizeProfile', () => {
  it('complète un ancien document sans réseaux ni tarifs complets', () => {
    const p = normalizeProfile({ name: 'Sara', email: 's@x.ma', rates: { story: 800 } as never });
    expect(p.name).toBe('Sara');
    expect(p.rates).toEqual({ story: 800, reel: 0, post: 0, tiktok: 0 });
    expect(p.networks.youtube).toEqual({ followers: 0, engagement: 0 });
  });
  it('gère un document absent', () => expect(normalizeProfile(undefined, 'x@y.ma').email).toBe('x@y.ma'));
});

describe('formulaire', () => {
  it('aller-retour profil → formulaire → profil', () => {
    const p = defaultProfile('a@b.ma', 'Sara');
    p.networks.instagram = { followers: 48200, engagement: 4.1 };
    p.rates.reel = 3000;
    const back = formToProfileUpdate(profileToForm(p));
    expect(back.networks.instagram).toEqual({ followers: 48200, engagement: 4.1 });
    expect(back.rates.reel).toBe(3000);
    expect(back.name).toBe('Sara');
  });
  it('affiche les zéros comme des champs vides', () => {
    expect(profileToForm(defaultProfile('a@b.ma')).rates.story).toBe('');
  });
  it('arrondit l’engagement à une décimale et les abonnés à l’unité', () => {
    const f = profileToForm(defaultProfile('a@b.ma'));
    f.engagement.tiktok = '6,34';
    f.followers.tiktok = '31 500,7';
    const u = formToProfileUpdate(f);
    expect(u.networks.tiktok).toEqual({ followers: 31501, engagement: 6.3 });
  });
});

describe('validateProfileForm', () => {
  const ok = () => ({ ...profileToForm(defaultProfile('a@b.ma', 'Sara')) });
  it('accepte un profil minimal', () => expect(validateProfileForm(ok())).toBeNull());
  it('exige un nom', () => expect(validateProfileForm({ ...ok(), name: ' ' })).toBe('Saisis ton nom.'));
  it('vérifie l’email pro', () => expect(validateProfileForm({ ...ok(), email: 'nope' })).toMatch(/email pro/));
  it('borne l’engagement', () => {
    const f = ok();
    f.engagement.instagram = '140';
    expect(validateProfileForm(f)).toMatch(/entre 0 et 100/);
  });
  it('vérifie l’ICE (15 chiffres)', () => {
    expect(validateProfileForm({ ...ok(), ice: '12345' })).toMatch(/15 chiffres/);
    expect(validateProfileForm({ ...ok(), ice: '001234567000089' })).toBeNull();
  });
});
