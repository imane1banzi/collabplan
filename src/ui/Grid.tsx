import { Children, useState, type ReactNode } from 'react';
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

/**
 * Grille `repeat(auto-fill, minmax(<min>px, 1fr))` : autant de colonnes de même largeur
 * que la place le permet.
 */
export function AutoGrid({ children, min, gap = 16 }: { children: ReactNode; min: number; gap?: number }) {
  const [width, setWidth] = useState(0);
  const items = Children.toArray(children);
  const cols = Math.max(1, Math.floor((width + gap) / (min + gap)));
  const rows: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols));
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ gap }}>
      {width
        ? rows.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row', gap }}>
              {Array.from({ length: cols }, (_, c) => (
                <View key={c} style={{ flex: 1, minWidth: 0 }}>
                  {row[c] ?? null}
                </View>
              ))}
            </View>
          ))
        : null}
    </View>
  );
}
