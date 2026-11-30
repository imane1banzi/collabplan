import { Children, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

/**
 * Grille de champs (`.fgrid` / `.fgrid4` de la maquette) : `columns` colonnes,
 * ramenée à `narrowColumns` sous 460 px de large.
 */
export function Grid({
  children,
  columns = 2,
  narrowColumns = 1,
  gap = 14,
}: {
  children: ReactNode;
  columns?: number;
  narrowColumns?: number;
  gap?: number;
}) {
  const { width } = useWindowDimensions();
  const cols = width < 460 ? narrowColumns : columns;
  const items = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols));

  return (
    <View style={{ gap }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap }}>
          {Array.from({ length: cols }, (_, c) => (
            <View key={c} style={{ flex: 1, minWidth: 0 }}>
              {row[c] ?? null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
