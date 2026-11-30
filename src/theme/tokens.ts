/**
 * Tokens de design repris du bloc `:root` de prototype/collabplan-prototype.html.
 * Toute couleur de l'interface doit venir d'ici.
 */
export const palettes = {
  light: {
    paper: '#F5F4F9',
    surface: '#FFFFFF',
    ink: '#1C1930',
    muted: '#625E76',
    line: '#E4E1EC',
    lineStrong: '#CDC8DA',
    tint: '#ECE8F6',
    accent: '#C8195A',
    accentInk: '#FFFFFF',
    ok: '#16794F',
    okBg: '#E1F2E9',
    warn: '#965800',
    warnBg: '#FBEED6',
    bad: '#B42B23',
    badBg: '#FBE3E0',
    idle: '#5B5770',
    idleBg: '#ECEAF2',
    brands: ['#C2457A', '#8A5526', '#2C63CF', '#2A7F6C', '#7A4FD0', '#B86F05'],
  },
  dark: {
    paper: '#14121C',
    surface: '#1D1A28',
    ink: '#EEEAF6',
    muted: '#A6A1B9',
    line: '#2E2A3C',
    lineStrong: '#454056',
    tint: '#292439',
    accent: '#F2558F',
    accentInk: '#22060F',
    ok: '#4CCB92',
    okBg: '#163126',
    warn: '#F2AE45',
    warnBg: '#352812',
    bad: '#F27A6E',
    badBg: '#3A1A18',
    idle: '#B6B1C8',
    idleBg: '#2A2638',
    brands: ['#E77AA6', '#D09A68', '#79A2F2', '#5DC0A8', '#AC8DF2', '#EBAA4A'],
  },
} as const;

export type Palette = {
  [K in keyof (typeof palettes)['light']]: K extends 'brands' ? readonly string[] : string;
};

/** Noms des polices chargées dans src/app/_layout.tsx. */
export const fonts = {
  display: 'BricolageGrotesque_700Bold',
  displayHeavy: 'BricolageGrotesque_800ExtraBold',
  body: 'InstrumentSans_400Regular',
  bodyMedium: 'InstrumentSans_500Medium',
  bodySemiBold: 'InstrumentSans_600SemiBold',
  bodyBold: 'InstrumentSans_700Bold',
} as const;

export const radius = { sm: 8, md: 10, lg: 16, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Largeur à partir de laquelle on affiche la barre latérale au lieu des onglets du bas. */
export const WIDE_BREAKPOINT = 820;
