import type { HHMM } from './types';

/**
 * Lit une heure saisie librement : `19:00`, `19h`, `19 h 30`, `19h30`, `9`, `0930`.
 * Renvoie `HH:MM`, ou `null` si l'heure n'est pas valide.
 */
export function parseTime(input: string): HHMM | null {
  const s = input.trim().toLowerCase();
  let h: number;
  let m: number;
  const compact = /^(\d{3,4})$/.exec(s);
  const parts = /^(\d{1,2})\s*(?:[:h.]\s*(\d{2})?)?$/.exec(s);
  if (compact) {
    const n = compact[1].padStart(4, '0');
    h = Number(n.slice(0, 2));
    m = Number(n.slice(2));
  } else if (parts) {
    h = Number(parts[1]);
    m = parts[2] ? Number(parts[2]) : 0;
  } else return null;
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
