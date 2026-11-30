import { CONTENT_TYPES, PLATFORMS, defaultProfile, type ContentType, type Platform, type Profile } from './types';

/** Lit un nombre saisi à la française : « 48 200 », « 4,1 ». Vide ou invalide → 0. Jamais négatif. */
export function parseDecimal(input: string): number {
  const n = parseFloat(input.replace(/[\s  ]/g, '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/** `48200` → `48 200`. */
export function formatInt(n: number): string {
  return Math.round(n || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** `48200` → `48,2 k`, `950` → `950` (comme `kfmt` de la maquette). */
export function formatCompact(n: number): string {
  if (n < 1000) return String(Math.round(n || 0));
  const k = Math.round((n / 1000) * 10) / 10;
  return `${formatInt(Math.trunc(k))}${k % 1 ? ',' + Math.round((k % 1) * 10) : ''} k`;
}

/** `4.1` → `4,1`. */
export function formatDecimal(n: number): string {
  return String(n).replace('.', ',');
}

/** `Salma Idrissi` → `SI`. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export function totalFollowers(p: Pick<Profile, 'networks'>): number {
  return PLATFORMS.reduce((s, k) => s + (p.networks[k]?.followers || 0), 0);
}

/** Réseaux renseignés (au moins un abonné), dans l'ordre Instagram, TikTok, Facebook, YouTube. */
export function activeNetworks(p: Pick<Profile, 'networks'>): Platform[] {
  return PLATFORMS.filter((k) => (p.networks[k]?.followers || 0) > 0);
}

/** Complète un document Firestore partiel (anciens comptes, champs ajoutés plus tard). */
export function normalizeProfile(data: Partial<Profile> | undefined, fallbackEmail = ''): Profile {
  const base = defaultProfile(data?.email ?? fallbackEmail);
  const d = data ?? {};
  return {
    ...base,
    ...d,
    networks: Object.fromEntries(
      PLATFORMS.map((k) => [k, { ...base.networks[k], ...(d.networks?.[k] ?? {}) }]),
    ) as Profile['networks'],
    rates: { ...base.rates, ...(d.rates ?? {}) },
    invoiceCounter: { ...base.invoiceCounter, ...(d.invoiceCounter ?? {}) },
  };
}

/** État du formulaire : tous les champs en texte, tels que saisis. */
export type ProfileForm = {
  name: string;
  handle: string;
  niche: string;
  city: string;
  email: string;
  phone: string;
  legalName: string;
  ice: string;
  address: string;
  rib: string;
  vatDefault: boolean;
  followers: Record<Platform, string>;
  engagement: Record<Platform, string>;
  rates: Record<ContentType, string>;
};

const numText = (n: number) => (n ? formatDecimal(n) : '');

export function profileToForm(p: Profile): ProfileForm {
  return {
    name: p.name,
    handle: p.handle,
    niche: p.niche,
    city: p.city,
    email: p.email,
    phone: p.phone,
    legalName: p.legalName,
    ice: p.ice,
    address: p.address,
    rib: p.rib,
    vatDefault: p.vatDefault,
    followers: Object.fromEntries(PLATFORMS.map((k) => [k, numText(p.networks[k].followers)])) as ProfileForm['followers'],
    engagement: Object.fromEntries(PLATFORMS.map((k) => [k, numText(p.networks[k].engagement)])) as ProfileForm['engagement'],
    rates: Object.fromEntries(CONTENT_TYPES.map((k) => [k, numText(p.rates[k])])) as ProfileForm['rates'],
  };
}

/** Champs modifiables par l'écran Profil (le reste du document n'est pas touché). */
export type ProfileUpdate = Omit<Profile, 'invoiceCounter' | 'createdAt'>;

export function formToProfileUpdate(f: ProfileForm): ProfileUpdate {
  return {
    name: f.name.trim(),
    handle: f.handle.trim(),
    niche: f.niche.trim(),
    city: f.city.trim(),
    email: f.email.trim(),
    phone: f.phone.trim(),
    legalName: f.legalName.trim(),
    ice: f.ice.trim(),
    address: f.address.trim(),
    rib: f.rib.trim(),
    vatDefault: f.vatDefault,
    networks: Object.fromEntries(
      PLATFORMS.map((k) => [
        k,
        {
          followers: Math.round(parseDecimal(f.followers[k])),
          engagement: Math.round(parseDecimal(f.engagement[k]) * 10) / 10,
        },
      ]),
    ) as Profile['networks'],
    rates: Object.fromEntries(CONTENT_TYPES.map((k) => [k, Math.round(parseDecimal(f.rates[k]))])) as Profile['rates'],
  };
}

/** Erreurs bloquantes, avec ce qu'il faut corriger. `null` si tout va bien. */
export function validateProfileForm(f: ProfileForm): string | null {
  if (!f.name.trim()) return 'Saisis ton nom.';
  if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) return "L'email pro n'est pas valide.";
  for (const k of PLATFORMS) {
    if (parseDecimal(f.engagement[k]) > 100) return 'Le taux d’engagement doit être entre 0 et 100 %.';
  }
  if (f.ice.trim() && !/^\d{15}$/.test(f.ice.replace(/\s/g, ''))) return "L'ICE doit contenir 15 chiffres.";
  return null;
}
