import { authErrorMessage, validateSignUp } from '../auth-errors';

describe('validateSignUp', () => {
  const ok = { name: 'Sara', email: 'sara@exemple.ma', password: 'secret1', confirm: 'secret1' };
  it('accepte un formulaire complet', () => expect(validateSignUp(ok)).toBeNull());
  it('exige un nom', () => expect(validateSignUp({ ...ok, name: '  ' })).toBe('Saisis ton nom.'));
  it('exige un email valide', () => expect(validateSignUp({ ...ok, email: 'sara' })).toMatch(/email valide/));
  it('exige 6 caractères', () =>
    expect(validateSignUp({ ...ok, password: '123', confirm: '123' })).toMatch(/6 caractères/));
  it('exige deux mots de passe identiques', () =>
    expect(validateSignUp({ ...ok, confirm: 'autre12' })).toMatch(/ne correspondent pas/));
});

describe('authErrorMessage', () => {
  it('traduit les identifiants invalides', () =>
    expect(authErrorMessage('auth/invalid-credential')).toBe('Email ou mot de passe incorrect.'));
  it('demande de se reconnecter si la connexion est trop ancienne (suppression du compte)', () =>
    expect(authErrorMessage('auth/requires-recent-login')).toMatch(/reconnecte-toi/));
  it('signale l’absence de réseau côté Firestore', () => expect(authErrorMessage('unavailable')).toMatch(/connexion internet/));
  it('a un message par défaut', () => expect(authErrorMessage('auth/inconnu')).toMatch(/Réessaie/));
});
