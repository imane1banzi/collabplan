/**
 * Génère l'icône, l'écran de démarrage et le favicon à partir du logo de la maquette
 * (anneau segmenté + point central, voir src/ui/icons.tsx).
 * Usage : node scripts/make-icons.js
 * pngjs est déjà présent dans node_modules (dépendance d'expo-notifications).
 */
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const OUT = path.join(__dirname, '..', 'assets', 'images');

// Couleurs reprises de src/theme/tokens.ts.
const light = { paper: '#F5F4F9', accent: '#C8195A', ink: '#1C1930' };
const dark = { paper: '#14121C', accent: '#F2558F', ink: '#EEEAF6' };

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// Logo dans un repère 28 × 28 : anneau r = 12, épaisseur 3, tirets « 15 3.85 » (4 segments), point r = 6.
const CIRC = 2 * Math.PI * 12;
const PERIOD = CIRC / 4;
const DASH = 15 * (PERIOD / 18.85);
function shapeAt(x, y) {
  const dx = x - 14;
  const dy = y - 14;
  const d = Math.hypot(dx, dy);
  if (d <= 6) return 'ink';
  if (Math.abs(d - 12) <= 1.5) {
    let a = Math.atan2(dy, dx);
    if (a < 0) a += 2 * Math.PI;
    if ((a * 12) % PERIOD < DASH) return 'accent';
  }
  return null;
}

/**
 * size : côté de l'image ; logo : largeur du logo en pixels ; bg : couleur de fond ou null (transparent).
 * colors : { accent, ink } ; mono : couleur unique pour tout le logo.
 */
function render({ size, logo, bg, colors, mono }) {
  const png = new PNG({ width: size, height: size });
  const SS = 4;
  const scale = 28 / logo;
  const offset = (size - logo) / 2;
  const bgRgb = bg ? hex(bg) : null;
  const acc = hex(mono ?? colors.accent);
  const ink = hex(mono ?? colors.ink);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, cov = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS - offset) * scale;
          const y = (py + (sy + 0.5) / SS - offset) * scale;
          const s = shapeAt(x, y);
          if (!s) continue;
          const c = s === 'ink' ? ink : acc;
          r += c[0]; g += c[1]; b += c[2]; cov++;
        }
      }
      const n = SS * SS;
      const i = (py * size + px) * 4;
      const alpha = cov / n;
      const fr = cov ? r / cov : 0, fg = cov ? g / cov : 0, fb = cov ? b / cov : 0;
      if (bgRgb) {
        png.data[i] = Math.round(fr * alpha + bgRgb[0] * (1 - alpha));
        png.data[i + 1] = Math.round(fg * alpha + bgRgb[1] * (1 - alpha));
        png.data[i + 2] = Math.round(fb * alpha + bgRgb[2] * (1 - alpha));
        png.data[i + 3] = 255;
      } else {
        png.data[i] = Math.round(fr);
        png.data[i + 1] = Math.round(fg);
        png.data[i + 2] = Math.round(fb);
        png.data[i + 3] = Math.round(alpha * 255);
      }
    }
  }
  return PNG.sync.write(png);
}

function solid(size, color) {
  const png = new PNG({ width: size, height: size });
  const [r, g, b] = hex(color);
  for (let i = 0; i < size * size * 4; i += 4) png.data.set([r, g, b, 255], i);
  return PNG.sync.write(png);
}

const files = {
  // iOS et icône générale : opaque, logo à 62 %.
  'icon.png': render({ size: 1024, logo: 640, bg: light.paper, colors: light }),
  // Android adaptatif : le logo doit tenir dans la zone sûre (66 % du centre).
  'android-icon-foreground.png': render({ size: 512, logo: 260, bg: null, colors: light }),
  'android-icon-background.png': solid(512, light.paper),
  'android-icon-monochrome.png': render({ size: 432, logo: 220, bg: null, colors: light, mono: '#FFFFFF' }),
  // Écran de démarrage (fond géré par app.json).
  'splash-icon.png': render({ size: 512, logo: 512, bg: null, colors: light }),
  'splash-icon-dark.png': render({ size: 512, logo: 512, bg: null, colors: dark }),
  'favicon.png': render({ size: 48, logo: 44, bg: null, colors: light }),
};

for (const [name, buf] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, name), buf);
  console.log('écrit', name);
}
