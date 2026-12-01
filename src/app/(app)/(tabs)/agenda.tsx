import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useAuth } from '@/auth/AuthProvider';
import { setPublicationDone, useCollaborations } from '@/data/collaborations';
import { useEvents } from '@/data/events';
import { caption, payInfo, plural } from '@/domain/collaboration';
import { addMonths, formatLong, formatMonth, monthGrid, todayISO, WEEKDAYS_SHORT } from '@/domain/dates';
import { eventEntries, eventsOn } from '@/domain/events';
import { capitalize, formatDH } from '@/domain/format';
import { publicationsOn, reminders } from '@/domain/reminders';
import { TYPE_LABELS, type AgendaEvent, type CollabWithItems, type ISODate } from '@/domain/types';
import { addEvent, addPublication, editEvent, editPublication, openCollaboration } from '@/lib/nav';
import { mix } from '@/theme/color';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Columns } from '@/ui/Columns';
import { Icon } from '@/ui/icons';
import { PageHead } from '@/ui/PageHead';
import { PublicationRow } from '@/ui/PublicationRow';
import { ReminderRow } from '@/ui/ReminderRow';
import { Panel, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

export default function Agenda() {
  const { colors } = useAppTheme();
  const { collabs, loading } = useCollaborations();
  const { events, loading: eventsLoading } = useEvents();
  const today = todayISO();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [day, setDay] = useState<ISODate>(today);

  return (
    <Screen>
      <PageHead
        kicker="Agenda"
        title="Ton planning de publications"
        actions={
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            <Button
              variant="quiet"
              label="Aujourd'hui"
              onPress={() => {
                setMonth(today.slice(0, 7));
                setDay(today);
              }}
            />
            <Button label="Nouvelle collaboration" onPress={() => router.push('/nouvelle')} icon={<Icon name="plus" size={16} color={colors.accentInk} />} />
          </View>
        }
      />
      {loading || eventsLoading ? (
        <ActivityIndicator style={{ marginTop: 24 }} />
      ) : (
        <Columns
          ratio={[2.4, 1]}
          left={<MonthPanel collabs={collabs} events={events} month={month} setMonth={setMonth} day={day} setDay={setDay} today={today} />}
          right={<DayPanel collabs={collabs} events={events} day={day} today={today} />}
        />
      )}
    </Screen>
  );
}

/** Ce qu'une case du calendrier affiche : publications et événements, par heure. */
type Entry = { key: string; time: string; label: string; color: string; done: boolean; event: boolean };

function dayEntries(collabs: CollabWithItems[], events: AgendaEvent[], d: ISODate, brands: readonly string[], accent: string): Entry[] {
  const pubs: Entry[] = publicationsOn(collabs, d).map(({ collab: c, pub }) => ({
    key: pub.id,
    time: pub.scheduledTime,
    label: `${pub.scheduledTime.slice(0, 2)}h ${TYPE_LABELS[pub.type]} ${c.brand}`,
    color: brands[c.colorIndex % brands.length],
    done: pub.done,
    event: false,
  }));
  const evs: Entry[] = eventsOn(events, d).map((e) => {
    const c = collabs.find((x) => x.id === e.collabId);
    return {
      key: e.id,
      time: e.time ?? '',
      label: e.time ? `${e.time.slice(0, 2)}h ${e.title}` : e.title,
      color: c ? brands[c.colorIndex % brands.length] : accent,
      done: false,
      event: true,
    };
  });
  return [...evs, ...pubs].sort((a, b) => a.time.localeCompare(b.time));
}

function MonthPanel({
  collabs,
  events,
  month,
  setMonth,
  day,
  setDay,
  today,
}: {
  collabs: CollabWithItems[];
  events: AgendaEvent[];
  month: string;
  setMonth: (m: string) => void;
  day: ISODate;
  setDay: (d: ISODate) => void;
  today: ISODate;
}) {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const compact = width < 640;
  const cells = monthGrid(month);
  const weeks: (ISODate | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  // Paiements attendus (reste à payer) par date limite.
  const dues = new Map<ISODate, { c: CollabWithItems; rest: number }[]>();
  collabs.forEach((c) => {
    const p = payInfo(c, c.payments, today);
    if (p.rest > 0 && c.dueDate) dues.set(c.dueDate, [...(dues.get(c.dueDate) ?? []), { c, rest: p.rest }]);
  });

  const border = { borderRightWidth: 1, borderBottomWidth: 1, borderColor: colors.line };

  return (
    <Panel>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <Text variant="h2" style={{ fontSize: 21, lineHeight: 26 }}>
          {formatMonth(month)}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <NavButton dir={-1} onPress={() => setMonth(addMonths(month, -1))} />
          <NavButton dir={1} onPress={() => setMonth(addMonths(month, 1))} />
        </View>
      </View>
      <View style={{ borderTopWidth: 1, borderLeftWidth: 1, borderColor: colors.line, borderRadius: 12, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row' }}>
          {WEEKDAYS_SHORT.map((d) => (
            <View key={d} style={[{ flex: 1, paddingVertical: compact ? 6 : 8, paddingHorizontal: compact ? 2 : 8, backgroundColor: colors.paper }, border]}>
              <Text variant="small" tone="muted" style={{ fontFamily: fonts.bodySemiBold, fontSize: 12, textAlign: compact ? 'center' : 'left' }}>
                {d}
              </Text>
            </View>
          ))}
        </View>
        {weeks.map((w, i) => (
          <View key={i} style={{ flexDirection: 'row' }}>
            {w.map((d, j) => {
              if (!d) return <View key={j} style={[{ flex: 1, minHeight: compact ? 58 : 104, backgroundColor: colors.paper }, border]} />;
              const entries = dayEntries(collabs, events, d, colors.brands, colors.accent);
              const nPubs = entries.filter((e) => !e.event).length;
              const nEvents = entries.length - nPubs;
              const du = dues.get(d) ?? [];
              const sel = d === day;
              const label = [formatLong(d), plural(nPubs, 'publication'), nEvents ? plural(nEvents, 'événement') : '', du.length ? 'paiement attendu' : '']
                .filter(Boolean)
                .join(', ');
              return (
                <Pressable
                  key={d}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  accessibilityState={{ selected: sel }}
                  onPress={() => setDay(d)}
                  style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                    {
                      flex: 1,
                      minWidth: 0,
                      minHeight: compact ? 58 : 104,
                      padding: compact ? 4 : 6,
                      gap: 3,
                      alignItems: compact ? 'center' : 'stretch',
                      backgroundColor: pressed || hovered ? colors.tint : colors.surface,
                    },
                    border,
                  ]}>
                  {sel ? <View pointerEvents="none" style={{ position: 'absolute', inset: 0, borderWidth: 2, borderColor: colors.ink }} /> : null}
                  <View
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 13,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: d === today ? colors.accent : 'transparent',
                    }}>
                    <Text style={{ fontFamily: fonts.bodySemiBold, fontSize: 13, color: d === today ? colors.accentInk : colors.ink }}>
                      {Number(d.slice(8))}
                    </Text>
                  </View>
                  {compact ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 3 }}>
                      {entries.map((e) => (
                        // Point rond : publication ; carré : événement.
                        <View key={e.key} style={{ width: 7, height: 7, borderRadius: e.event ? 1.5 : 4, backgroundColor: e.color, opacity: e.done ? 0.45 : 1 }} />
                      ))}
                      {du.map((x) => (
                        <View key={x.c.id} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.warn }} />
                      ))}
                    </View>
                  ) : (
                    <>
                      {entries.slice(0, 3).map((e) => (
                        <Chip
                          key={e.key}
                          bg={e.event ? colors.tint : mix(e.color, colors.surface, 0.15)}
                          fg={e.event ? colors.ink : e.color}
                          done={e.done}
                          mark={e.event ? e.color : undefined}>
                          {e.label}
                        </Chip>
                      ))}
                      {entries.length > 3 ? (
                        <Text variant="small" tone="muted" style={{ fontSize: 11.5, fontFamily: fonts.bodySemiBold }}>
                          +{entries.length - 3}
                        </Text>
                      ) : null}
                      {du.map((x) => (
                        <Chip key={x.c.id} bg={colors.warnBg} fg={colors.warn}>
                          {`${formatDH(x.rest)} ${x.c.brand}`}
                        </Chip>
                      ))}
                    </>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <Text variant="small" tone="muted">
        Touche un jour pour voir son détail, ajouter un événement ou une publication.
      </Text>
    </Panel>
  );
}

/** Puce d'une case. `mark` : petit carré de couleur pour distinguer un événement d'une publication. */
function Chip({ bg, fg, done, mark, children }: { bg: string; fg: string; done?: boolean; mark?: string; children: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: bg,
        borderRadius: 5,
        paddingHorizontal: 6,
        paddingVertical: 1,
        opacity: done ? 0.55 : 1,
      }}>
      {mark ? <View style={{ width: 6, height: 6, borderRadius: 1.5, backgroundColor: mark }} /> : null}
      <Text
        numberOfLines={1}
        style={{
          flexShrink: 1,
          color: fg,
          fontFamily: fonts.bodySemiBold,
          fontSize: 11.5,
          lineHeight: 16,
          textDecorationLine: done ? 'line-through' : 'none',
        }}>
        {children}
      </Text>
    </View>
  );
}

function DayPanel({ collabs, events, day, today }: { collabs: CollabWithItems[]; events: AgendaEvent[]; day: ISODate; today: ISODate }) {
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const items = publicationsOn(collabs, day);
  const dayEvents = eventEntries(eventsOn(events, day), day, day, collabs);
  const rems = reminders(collabs, day, day, today).filter((r) => r.kind !== 'pub');

  return (
    <Panel>
      <Text variant="h2">{day === today ? "Aujourd'hui" : capitalize(formatLong(day))}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button label="Ajouter un événement" onPress={() => addEvent({ date: day })} style={{ minHeight: 38, paddingHorizontal: 14 }} />
        <Button variant="quiet" label="Ajouter une publication" onPress={() => addPublication({ date: day })} style={{ minHeight: 38, paddingHorizontal: 14 }} />
      </View>

      {dayEvents.length ? (
        <View>
          <Text variant="h3" style={{ marginBottom: 2 }}>
            Événements
          </Text>
          {dayEvents.map((r) => (
            <ReminderRow key={r.eventId} r={r} onPress={() => editEvent(r.eventId!)} />
          ))}
        </View>
      ) : null}

      {items.length ? (
        <View>
          <Text variant="h3" style={{ marginBottom: 6 }}>
            Publications
          </Text>
          {items.map(({ collab: c, pub }, i) => (
            <PublicationRow
              key={pub.id}
              first={i === 0}
              narrow
              pub={pub}
              brand={c.brand}
              color={colors.brands[c.colorIndex % colors.brands.length]}
              caption={caption(c)}
              onToggle={(d) => setPublicationDone(user!.uid, c.id, pub.id, d)}
              onOpenBrand={() => openCollaboration(c.id)}
              onEdit={() => editPublication(c.id, pub.id)}
            />
          ))}
        </View>
      ) : dayEvents.length ? null : (
        <Text tone="muted">Rien de prévu ce jour-là.</Text>
      )}

      {rems.length ? (
        <View>
          <Text variant="h3" style={{ marginBottom: 4 }}>
            Rappels
          </Text>
          {rems.map((r, i) => (
            <ReminderRow key={i} r={r} />
          ))}
        </View>
      ) : null}
    </Panel>
  );
}

function NavButton({ dir, onPress }: { dir: -1 | 1; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dir < 0 ? 'Mois précédent' : 'Mois suivant'}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 38,
        height: 38,
        borderRadius: 19,
        borderWidth: 1,
        borderColor: colors.lineStrong,
        backgroundColor: pressed ? colors.tint : colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
      })}>
      <Svg width={18} height={18} viewBox="0 0 24 24">
        <Path d={dir < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} fill="none" stroke={colors.ink} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    </Pressable>
  );
}
