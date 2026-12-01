import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { useCollaborations, type CollabBundle } from '@/data/collaborations';
import { collabPhase, PHASE_FILTERS, payInfo, platformsText, plural, storyStats, type CollabPhase } from '@/domain/collaboration';
import { formatShort, todayISO } from '@/domain/dates';
import { formatDH, formatDuration } from '@/domain/format';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { FormError } from '@/ui/AuthHeader';
import { Button } from '@/ui/Button';
import { Chips } from '@/ui/Chips';
import { AutoGrid } from '@/ui/Grid';
import { Icon } from '@/ui/icons';
import { PageHead } from '@/ui/PageHead';
import { PayPill } from '@/ui/Pill';
import { Panel, Screen } from '@/ui/Screen';
import { SegmentBar, StoryRing } from '@/ui/StoryRing';
import { Text } from '@/ui/Text';

type Filter = 'all' | CollabPhase;

export default function Collaborations() {
  const { colors } = useAppTheme();
  const { collabs, loading, error } = useCollaborations();
  const [filter, setFilter] = useState<Filter>('all');
  const today = todayISO();
  const list = collabs.filter((c) => filter === 'all' || collabPhase(c, today) === filter);

  return (
    <Screen>
      <PageHead
        kicker="Collaborations"
        title={loading ? 'Collaborations' : plural(collabs.length, 'collaboration')}
        actions={
          <Button
            label="Nouvelle collaboration"
            onPress={() => router.push('/nouvelle')}
            icon={<Icon name="plus" size={16} color={colors.accentInk} />}
          />
        }
      />
      <Chips label="Filtrer" options={PHASE_FILTERS} value={filter} onChange={setFilter} />
      {error ? <FormError message={error} /> : null}
      {loading ? (
        <ActivityIndicator style={{ marginTop: 24 }} />
      ) : !collabs.length ? (
        <Panel>
          <Text variant="h2">Ta première collaboration</Text>
          <Text tone="muted">
            Remplis la fiche d’une marque : CollabPlan prépare la stratégie et place chaque publication dans ton agenda.
          </Text>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label="Ajouter une collaboration" onPress={() => router.push('/nouvelle')} />
          </View>
        </Panel>
      ) : list.length ? (
        <AutoGrid min={260}>
          {list.map((c) => (
            <CollabCard key={c.id} c={c} today={today} />
          ))}
        </AutoGrid>
      ) : (
        <Text tone="muted">Aucune collaboration dans cette catégorie.</Text>
      )}
    </Screen>
  );
}

function CollabCard({ c, today }: { c: CollabBundle; today: string }) {
  const { colors } = useAppTheme();
  const color = colors.brands[c.colorIndex % colors.brands.length];
  const done = c.publications.filter((p) => p.done).length;
  const pay = payInfo(c, c.payments, today);
  const s = storyStats(c.storyCommitSeconds, c.publications);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${c.brand}, ouvrir la fiche`}
      onPress={() => router.push(`/collaborations/${c.id}`)}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        flex: 1,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: pressed || hovered ? colors.lineStrong : colors.line,
        borderRadius: 16,
        padding: 16,
        gap: 12,
      })}>
      <SegmentBar items={c.publications} color={color} />
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <StoryRing brand={c.brand} items={c.publications} color={color} size={48} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="h3" style={{ fontSize: 17 }} numberOfLines={1}>
            {c.brand}
          </Text>
          <Text variant="small" tone="muted">
            {c.category}, {platformsText(c.platforms)}
          </Text>
        </View>
      </View>
      <Text variant="small" tone="muted">
        {`Du ${formatShort(c.startDate)} au ${formatShort(c.endDate)}`.replace(/\.$/, '')}. {done} sur {c.publications.length} publiés.
        {s.commit ? ` Stories : ${formatDuration(s.published)} sur ${formatDuration(s.commit)}.` : ''}
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 'auto' }}>
        <Text style={{ fontFamily: fonts.bodySemiBold, fontVariant: ['tabular-nums'] }}>{formatDH(c.budget)}</Text>
        <PayPill status={pay.status} />
      </View>
    </Pressable>
  );
}
