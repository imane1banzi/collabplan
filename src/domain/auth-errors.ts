/** Traduit un code d'erreur Firebase Auth en message court, en français et au tutoiement. */
export function authErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'auth/invalid-email':
      return "Cette adresse email n'est pas valide.";
    case 'auth/missing-password':
      return 'Saisis ton mot de passe.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cet email. Connecte-toi.';
    case 'auth/weak-password':
      return 'Choisis un mot de passe d’au moins 6 caractères.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Réessaie dans quelques minutes.';
    case 'auth/network-request-failed':
      return 'Pas de connexion internet. Vérifie ton réseau.';
    case 'auth/requires-recent-login':
      return 'Pour ta sécurité, déconnecte-toi puis reconnecte-toi avant de réessayer.';
    case 'unavailable':
      return 'Pas de connexion internet. Vérifie ton réseau.';
    case 'auth/operation-not-allowed':
      return "La connexion par email n'est pas activée dans Firebase.";
    default:
      return 'Une erreur est survenue. Réessaie.';
  }
}

export function validateSignUp(input: { name: string; email: string; password: string; confirm: string }): string | null {
  if (!input.name.trim()) return 'Saisis ton nom.';
  if (!/^\S+@\S+\.\S+$/.test(input.email.trim())) return "Saisis une adresse email valide.";
  if (input.password.length < 6) return 'Choisis un mot de passe d’au moins 6 caractères.';
  if (input.password !== input.confirm) return 'Les deux mots de passe ne correspondent pas.';
  return null;
}
