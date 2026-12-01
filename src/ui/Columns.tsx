import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

/**
 * Deux colonnes (`.cols` de la maquette, 1.6fr / 1fr par défaut) sur grand écran,
 * empilées en dessous de `breakpoint`.
 */
export function Columns({
  left,
  right,
  ratio = [1.6, 1],
  breakpoint = 1100,
}: {
  left: ReactNode;
  right: ReactNode;
  ratio?: [number, number];
  breakpoint?: number;
}) {
  const { width } = useWindowDimensions();
  if (width < breakpoint) {
    return (
      <>
        {left}
        {right}
      </>
    );
  }
  return (
    <View style={{ flexDirection: 'row', gap: 20, alignItems: 'flex-start' }}>
      <View style={{ flex: ratio[0], minWidth: 0, gap: 20 }}>{left}</View>
      <View style={{ flex: ratio[1], minWidth: 0, gap: 20 }}>{right}</View>
    </View>
  );
}
