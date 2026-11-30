import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from './Text';

/** En-tête de page (`.head` de la maquette) : sur-titre, titre, actions. */
export function PageHead({ kicker, title, actions }: { kicker?: string; title: string; actions?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
      <View style={{ flexShrink: 1 }}>
        {kicker ? (
          <Text tone="muted" variant="label" style={{ marginBottom: 6 }}>
            {kicker}
          </Text>
        ) : null}
        <Text variant="h1" accessibilityRole="header">
          {title}
        </Text>
      </View>
      {actions}
    </View>
  );
}

/** Bloc vide en attendant les phases suivantes. */
export function ComingSoon({ phase, children }: { phase: number; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text tone="muted">{children}</Text>
      <Text variant="small" tone="muted">
        Arrive en phase {phase}.
      </Text>
    </View>
  );
}
