/**
 * Équivalent de `color-mix(in srgb, <couleur> p%, <fond>)` de la maquette :
 * mélange deux couleurs hexadécimales `#RRGGBB`.
 */
export function mix(color: string, base: string, ratio: number): string {
  const c = hexToRgb(color);
  const b = hexToRgb(base);
  const ch = (i: number) =>
    Math.round(c[i] * ratio + b[i] * (1 - ratio))
      .toString(16)
      .padStart(2, '0');
  return `#${ch(0)}${ch(1)}${ch(2)}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}
