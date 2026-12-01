/** `8000` → `8 000 DH` (fr-FR, sans décimales, espaces normales). */
export function formatDH(amount: number): string {
  const n = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${n} DH`;
}

/** `90` → `1 min 30 s`, `45` → `45 s`, `120` → `2 min`. */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const min = Math.floor(s / 60);
  const rest = s % 60;
  if (min === 0) return `${rest} s`;
  if (rest === 0) return `${min} min`;
  return `${min} min ${rest} s`;
}

/** `"19:00"` → `19 h 00`. */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':');
  return `${Number(h)} h ${m.padStart(2, '0')}`;
}

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** `2026-11-30` → `lundi 30 novembre` (sans dépendre d'Intl, absent de certains moteurs JS mobiles). */
export function formatLongDate(d: Date): string {
  return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`;
}

/** Date locale → `YYYY-MM-DD`. */
export function toISODate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Première lettre en majuscule : `mardi 1 décembre` → `Mardi 1 décembre`. */
export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
