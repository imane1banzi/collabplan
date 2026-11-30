import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** Icônes reprises de la maquette (objet `icons`). */
export type IconName = 'aujourdhui' | 'agenda' | 'collaborations' | 'finances' | 'profil' | 'plus';

export function Icon({ name, color, size = 22 }: { name: IconName; color: string; size?: number }) {
  const common = { fill: 'none', stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const };
  switch (name) {
    case 'aujourdhui':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={4} {...common} />
          <Path
            d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            {...common}
          />
        </Svg>
      );
    case 'agenda':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Rect x={3} y={5} width={18} height={16} rx={3} {...common} />
          <Path d="M3 10h18M8 3v4M16 3v4" {...common} />
        </Svg>
      );
    case 'collaborations':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={8} cy={9} r={4.5} fill="none" stroke={color} strokeWidth={1.8} />
          <Circle cx={16} cy={15} r={4.5} fill="none" stroke={color} strokeWidth={1.8} />
        </Svg>
      );
    case 'finances':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path
            d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1z"
            fill="none"
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Path d="M4 7V6a2 2 0 0 1 2-2h10v3" fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
          <Circle cx={16} cy={13.5} r={1.3} fill={color} />
        </Svg>
      );
    case 'profil':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx={12} cy={8.5} r={4} {...common} />
          <Path d="M4.5 20.5c1.4-3.6 4.3-5.5 7.5-5.5s6.1 1.9 7.5 5.5" {...common} />
        </Svg>
      );
    case 'plus':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M12 5v14M5 12h14" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      );
  }
}

/** Logo CollabPlan : anneau segmenté + point central. */
export function Logo({ accent, ink, size = 28 }: { accent: string; ink: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Circle cx={14} cy={14} r={12} fill="none" stroke={accent} strokeWidth={3} strokeDasharray="15 3.85" />
      <Circle cx={14} cy={14} r={6} fill={ink} />
    </Svg>
  );
}
