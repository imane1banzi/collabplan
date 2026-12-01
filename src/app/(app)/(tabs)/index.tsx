import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { setPublicationDone, useCollaborations } from '@/data/collaborations';
import { useEvents } from '@/data/events';
import { eventEntries } from '@/domain/events';
import type { Reminder } from '@/domain/reminders';
import { editEvent, editPublication } from '@/lib/nav';
import { useNotifications } from '@/data/notifications';
import { caption, collabPhase } from '@/domain/collaboration';
import { addDays, formatLong, formatShort, todayISO } from '@/domain/dates';
import { capitalize, formatDH, formatDuration } from '@/domain/format';
import { groupByDate, moneySummary, publicationsOn, reminders, ringCollabs, storyOverview, todayHeadline } from '@/domain/reminders';
import type { CollabWithItems } from '@/domain/types';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { FormError } from '@/ui/AuthHeader';
import { Button } from '@/ui/Button';
import { Columns } from '@/ui/Columns';
import { Icon } from '@/ui/icons';
import { PageHead } from '@/ui/PageHead';
import { PayPill } from '@/ui/Pill';
import { PublicationRow } from '@/ui/PublicationRow';
import { ReminderRow } from '@/ui/ReminderRow';
import { Panel, Screen } from '@/ui/Screen';
import { StoryRing } from '@/ui/StoryRing';
import { Text } from '@/ui/Text';

const openCollab = (id: string, tab?: string) =>
  router.push({ pathname: '/collaborations/[id]', params: tab ? { id, tab } : { id } });
const openNew = () => router.push('/nouvelle');
const byTime = (list: Reminder[]) => list.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

export default function Aujourdhui() {
  const { colors } = useAppTheme();
  const { collabs, loading, error } = useCollaborations();
  const today = todayISO();
  const items = publicationsOn(collabs, today);

  return (
    <Screen>
      <PageHead
        kicker={capitalize(formatLong(today))}
        title={loading ? "Aujourd'hui" : todayHeadline(items)}
        actions={<Button label="Nouvelle collaboration" onPress={openNew} icon={<Icon name="plus" size={16} color={colors.accentInk} />} />}
      />
      {error ? <FormError message={error} /> : null}
      {loading ? (
        <ActivityIndicator style={{ marginTop: 24 }} />
      ) : (
        <>
          <NotificationBanner />
          <Rings collabs={collabs} today={today} />
          <Columns
            left={
              <>
                <TodayPanel collabs={collabs} today={today} />
                <WeekPanel collabs={collabs} today={today} />
              </>
            }
            right={
              <>
                <MoneyPanel collabs={collabs} today={today} />
                <StoryPanel collabs={collabs} today={today} />
              </>
            }
          />
        </>
      )}
    </Screen>
  );
}

function PanelHead({ title, sub, action }: { title: string; sub?: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
      <Text variant="h2">{title}</Text>
      {sub ? (
        <Text variant="small" tone="muted">
          {sub}
        </Text>
      ) : null}
      {action ? <Button variant="link" label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}

function NotificationBanner() {
  const { status, request } = useNotifications();
  if (status !== 'undetermined' && status !== 'denied') return null;
  return (
    <Panel>
      <Text variant="h3">Active les rappels</Text>
      <Text tone="muted">
        {status === 'denied'
          ? 'Les notifications sont bloquées. Autorise-les dans les réglages de ton téléphone pour recevoir tes rappels au bon moment.'
          : 'CollabPlan te prévient quand il faut préparer, faire valider, publier, noter tes stats ou relancer un paiement.'}
      </Text>
      {status === 'undetermined' ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Button label="Activer les rappels" onPress={request} />
        </View>
      ) : null}
    </Panel>
  );
}

function Rings({ collabs, today }: { collabs: CollabWithItems[]; today: string }) {
  const { colors } = useAppTheme();
  const list = ringCollabs(collabs, today);
  return (
    <Panel>
      <PanelHead title="Tes collaborations en cours" sub="Chaque trait de l'anneau est une publication" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingVertical: 4 }}>
        {list.map((c) => {
          const done = c.publications.filter((p) => p.done).length;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              accessibilityLabel={`${c.brand}, ouvrir la fiche`}
              onPress={() => openCollab(c.id)}
              style={{ width: 92, alignItems: 'center', gap: 6 }}>
              <StoryRing brand={c.brand} items={c.publications} color={colors.brands[c.colorIndex % colors.brands.length]} size={72} />
              <Text numberOfLines={1} style={{ fontFamily: fonts.bodySemiBold, fontSize: 13.5, maxWidth: 88 }}>
                {c.brand}
              </Text>
              <Text variant="small" tone="muted" style={{ fontSize: 12, marginTop: -6 }}>
                {collabPhase(c, today) === 'upcoming' ? `Dès le ${formatShort(c.startDate)}` : `${done}/${c.publications.length} publiés`}
              </Text>
            </Pressable>
          );
        })}
        <Pressable accessibilityRole="button" accessibilityLabel="Nouvelle collaboration" onPress={openNew} style={{ width: 92, alignItems: 'center', gap: 6 }}>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              borderWidth: 2,
              borderStyle: 'dashed',
              borderColor: colors.lineStrong,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <View style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="plus" size={22} color={colors.muted} />
            </View>
          </View>
          <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 13.5 }}>Ajouter</Text>
        </Pressable>
      </ScrollView>
    </Panel>
  );
}

function TodayPanel({ collabs, today }: { collabs: CollabWithItems[]; today: string }) {
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const items = publicationsOn(collabs, today);
  const { events } = useEvents();
  // Événements du jour, puis rappels (relances, rapport…), par heure.
  const rems = byTime([...eventEntries(events, today, today, collabs), ...reminders(collabs, today, today, today).filter((r) => r.kind !== 'pub')]);

  return (
    <Panel>
      <PanelHead title="À publier aujourd'hui" sub="Coche quand c'est en ligne" />
      {items.length ? (
        <View>
          {items.map(({ collab: c, pub }, i) => (
            <PublicationRow
              key={pub.id}
              first={i === 0}
              pub={pub}
              brand={c.brand}
              color={colors.brands[c.colorIndex % colors.brands.length]}
              caption={caption(c)}
              onToggle={(d) => setPublicationDone(user!.uid, c.id, pub.id, d)}
              onOpenBrand={() => openCollab(c.id)}
              onEdit={() => editPublication(c.id, pub.id)}
            />
          ))}
        </View>
      ) : (
        <Text tone="muted">Aucune publication prévue. Profite pour préparer les contenus des prochains jours.</Text>
      )}
      {rems.length ? (
        <View>
          {rems.map((r, i) => (
            <ReminderRow key={i} r={r} onPress={r.eventId ? () => editEvent(r.eventId!) : undefined} />
          ))}
        </View>
      ) : null}
    </Panel>
  );
}

function WeekPanel({ collabs, today }: { collabs: CollabWithItems[]; today: string }) {
  const { events } = useEvents();
  const from = addDays(today, 1);
  const to = addDays(today, 7);
  const groups = groupByDate(byTime([...reminders(collabs, from, to, today), ...eventEntries(events, from, to, collabs)]));
  return (
    <Panel>
      <PanelHead title="Rappels des 7 prochains jours" action={{ label: "Voir l'agenda", onPress: () => router.navigate('/agenda') }} />
      {groups.length ? (
        <View style={{ gap: 16 }}>
          {groups.map(([d, list]) => (
            <View key={d}>
              <Text variant="small" tone="muted" style={{ fontFamily: fonts.bodySemiBold, marginBottom: 4 }}>
                {d === addDays(today, 1) ? 'Demain' : capitalize(formatLong(d))}
              </Text>
              {list.map((r, i) => (
                <ReminderRow key={i} r={r} onPress={r.eventId ? () => editEvent(r.eventId!) : undefined} />
              ))}
            </View>
          ))}
        </View>
      ) : (
        <Text tone="muted">Aucun rappel cette semaine.</Text>
      )}
    </Panel>
  );
}

function Figure({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'bad' }) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <Text variant="small" tone="muted">
        {label}
      </Text>
      <Text variant="figure" tone={tone ?? 'ink'} style={{ fontSize: 19, lineHeight: 24 }} adjustsFontSizeToFit numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function MoneyPanel({ collabs, today }: { collabs: CollabWithItems[]; today: string }) {
  const { colors } = useAppTheme();
  const m = moneySummary(collabs, today);
  return (
    <Panel>
      <PanelHead title="Ton argent" action={{ label: 'Détails', onPress: () => router.navigate('/finances') }} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Figure label="Reçu ce mois-ci" value={formatDH(m.receivedThisMonth)} tone="ok" />
        <Figure label="En attente" value={formatDH(m.pending)} />
        <Figure label="En retard" value={formatDH(m.late)} tone={m.late ? 'bad' : undefined} />
      </View>
      <View>
        {m.toReceive.length ? (
          m.toReceive.map(({ collab: c, rest, status }, i) => (
            <View
              key={c.id}
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                paddingVertical: 10,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: colors.line,
              }}>
              <View style={{ flexShrink: 1 }}>
                <Button variant="link" label={c.brand} onPress={() => openCollab(c.id, 'paiements')} />
                <Text variant="small" tone="muted">
                  {formatDH(rest)} à recevoir{c.dueDate ? ` avant le ${formatShort(c.dueDate)}` : ''}
                </Text>
              </View>
              <PayPill status={status} />
            </View>
          ))
        ) : (
          <Text tone="muted">Tout est payé.</Text>
        )}
      </View>
    </Panel>
  );
}

function StoryPanel({ collabs, today }: { collabs: CollabWithItems[]; today: string }) {
  const { colors } = useAppTheme();
  const list = storyOverview(collabs, today);
  if (!list.length) return null;
  return (
    <Panel>
      <Text variant="h2">Temps de story par marque</Text>
      <View>
        {list.map(({ collab: c, stats: s }, i) => {
          const pct = s.commit ? Math.min(100, Math.round((s.published / s.commit) * 100)) : 0;
          return (
            <View key={c.id} style={{ gap: 6, paddingVertical: 10, paddingTop: i ? 10 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <Button variant="link" label={c.brand} onPress={() => openCollab(c.id, 'planning')} />
                <Text variant="small" tone="muted">
                  {s.commit ? `Reste ${formatDuration(s.remaining)}` : 'Temps non indiqué'}
                </Text>
              </View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.tint, overflow: 'hidden' }}>
                <View style={{ width: `${pct}%`, height: '100%', borderRadius: 4, backgroundColor: colors.brands[c.colorIndex % colors.brands.length] }} />
              </View>
              <Text variant="small" tone="muted">
                {formatDuration(s.published)} publiées sur {s.commit ? formatDuration(s.commit) : '?'} engagées
              </Text>
            </View>
          );
        })}
      </View>
    </Panel>
  );
}
