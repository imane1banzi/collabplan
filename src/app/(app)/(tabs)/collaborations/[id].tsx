import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useAuth } from '@/auth/AuthProvider';
import { setCheck, setPublicationDone, useCollaboration, type CollabBundle } from '@/data/collaborations';
import { useEvents } from '@/data/events';
import { eventLabel } from '@/domain/events';
import { addEvent, addPublication, editCollaboration, editEvent, editPublication } from '@/lib/nav';
import {
  ANGLES,
  caption,
  checklist,
  contentLabel,
  GOALS,
  OBJECTIVE_LABELS,
  payInfo,
  platformsText,
  plural,
  storyStats,
  strategySteps,
} from '@/domain/collaboration';
import { diffDays, formatDay, formatShort, todayISO } from '@/domain/dates';
import { formatDuration, formatTime } from '@/domain/format';
import { CONTENT_TYPES, TYPE_LABELS, type Publication } from '@/domain/types';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Checkbox } from '@/ui/Checkbox';
import { Columns } from '@/ui/Columns';
import { AutoGrid } from '@/ui/Grid';
import { ComingSoon } from '@/ui/PageHead';
import { PayPill, Pill } from '@/ui/Pill';
import { PublicationRow } from '@/ui/PublicationRow';
import { Panel, Screen } from '@/ui/Screen';
import { StoryRing } from '@/ui/StoryRing';
import { Text } from '@/ui/Text';

const TABS = [
  { key: 'resume', label: 'Résumé' },
  { key: 'strategie', label: 'Stratégie' },
  { key: 'planning', label: 'Planning' },
  { key: 'paiements', label: 'Paiements' },
  { key: 'rapport', label: 'Rapport' },
  { key: 'facture', label: 'Facture' },
] as const;
type Tab = (typeof TABS)[number]['key'];

const isTab = (t: unknown): t is Tab => TABS.some((x) => x.key === t);

export default function CollaborationDetail() {
  const params = useLocalSearchParams<{ id: string; tab?: string }>();
  const { collab, loading } = useCollaboration(params.id);
  const [tab, setTab] = useState<Tab>(isTab(params.tab) ? params.tab : 'resume');

  return (
    <Screen>
      <BackButton />
      {collab ? (
        <>
          <Header c={collab} />
          <TabBar value={tab} onChange={setTab} />
          {tab === 'resume' ? <Resume c={collab} goTo={setTab} /> : null}
          {tab === 'strategie' ? <Strategy c={collab} /> : null}
          {tab === 'planning' ? <Planning c={collab} /> : null}
          {tab === 'paiements' ? (
            <Panel>
              <ComingSoon phase={5}>Budget, paiements reçus, relances et reste à payer.</ComingSoon>
            </Panel>
          ) : null}
          {tab === 'rapport' ? (
            <Panel>
              <ComingSoon phase={7}>Statistiques par publication et résumé à envoyer à la marque.</ComingSoon>
            </Panel>
          ) : null}
          {tab === 'facture' ? (
            <Panel>
              <ComingSoon phase={7}>Facture numérotée générée à partir de ton profil, avec export PDF.</ComingSoon>
            </Panel>
          ) : null}
        </>
      ) : loading ? (
        <ActivityIndicator style={{ marginTop: 24 }} />
      ) : (
        <Panel>
          <Text variant="h2">Collaboration introuvable</Text>
          <Text tone="muted">Elle a peut-être été supprimée.</Text>
        </Panel>
      )}
    </Screen>
  );
}

function BackButton() {
  const { colors } = useAppTheme();
  return (
    <View style={{ alignSelf: 'flex-start', marginBottom: -8 }}>
      <Button
        variant="quiet"
        label="Collaborations"
        // Toujours vers la liste : la fiche peut avoir été ouverte depuis la modale de création.
        onPress={() => router.navigate('/collaborations')}
        icon={
          <Svg width={14} height={14} viewBox="0 0 24 24">
            <Path d="M15 6l-6 6 6 6" fill="none" stroke={colors.ink} strokeWidth={2.4} strokeLinecap="round" />
          </Svg>
        }
        style={{ minHeight: 36, paddingHorizontal: 12 }}
      />
    </View>
  );
}

const brandColor = (c: CollabBundle, brands: readonly string[]) => brands[c.colorIndex % brands.length];

function Header({ c }: { c: CollabBundle }) {
  const { colors } = useAppTheme();
  const pay = payInfo(c, c.payments, todayISO());
  const done = c.publications.filter((p) => p.done).length;
  const s = storyStats(c.storyCommitSeconds, c.publications);

  return (
    <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
      <StoryRing brand={c.brand} items={c.publications} color={brandColor(c, colors.brands)} size={88} />
      <View style={{ flex: 1, minWidth: 200, gap: 6 }}>
        <Text variant="h1" accessibilityRole="header">
          {c.brand}
        </Text>
        <Text tone="muted">
          {c.category}, {platformsText(c.platforms)}, du {formatShort(c.startDate)} au {formatShort(c.endDate)}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <PayPill status={pay.status} />
          <Pill label={`${done}/${c.publications.length} publiés`} />
          {s.commit ? <Pill label={`Stories : ${formatDuration(s.published)} sur ${formatDuration(s.commit)}`} /> : null}
        </View>
      </View>
      <Button variant="quiet" label="Modifier la fiche" onPress={() => editCollaboration(c.id)} style={{ minHeight: 38 }} />
    </View>
  );
}

function TabBar({ value, onChange }: { value: Tab; onChange: (t: Tab) => void }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = t.key === value;
          return (
            <Pressable
              key={t.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(t.key)}
              style={{
                paddingVertical: 10,
                paddingHorizontal: 14,
                borderBottomWidth: 2,
                borderBottomColor: on ? colors.accent : 'transparent',
                marginBottom: -1,
              }}>
              <Text style={{ fontFamily: fonts.bodySemiBold, color: on ? colors.ink : colors.muted }}>{t.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/* ---------- Résumé ---------- */

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: 2 }}>
      <Text variant="small" tone="muted">
        {label}
      </Text>
      {typeof children === 'string' ? <Text>{children}</Text> : children}
    </View>
  );
}

function Resume({ c, goTo }: { c: CollabBundle; goTo: (t: Tab) => void }) {
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const s = storyStats(c.storyCommitSeconds, c.publications);
  const next = c.publications.find((p) => !p.done);

  return (
    <>
      <Panel>
        <AutoGrid min={220} gap={16}>
          <Fact label="Contenus demandés">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
              {CONTENT_TYPES.filter((k) => c.counts[k]).map((k) => (
                <View key={k} style={{ backgroundColor: colors.tint, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <Text variant="label">
                    {c.counts[k]} {contentLabel(k, c.counts[k])}
                  </Text>
                </View>
              ))}
            </View>
          </Fact>
          {c.counts.story ? (
            <Fact label="Temps de story engagé">
              <Text>
                {s.commit
                  ? `${formatDuration(s.commit)}, dont ${formatDuration(s.published)} publiées. Reste ${formatDuration(s.remaining)}. `
                  : 'Non indiqué. '}
                <Text
                  accessibilityRole="link"
                  onPress={() => goTo('planning')}
                  style={{ fontFamily: fonts.bodySemiBold, textDecorationLine: 'underline' }}>
                  Voir le détail
                </Text>
              </Text>
            </Fact>
          ) : null}
          <Fact label="Objectif">{OBJECTIVE_LABELS[c.objective]}</Fact>
          <Fact label="Code promo">
            {c.promoCode ? <Text style={{ fontFamily: fonts.bodyBold }}>{c.promoCode}</Text> : <Text>Aucun</Text>}
          </Fact>
          <Fact label="Lien">{c.link || 'Aucun'}</Fact>
          <Fact label="Hashtags et mentions">{c.hashtags || 'Aucun'}</Fact>
          <Fact label="Validation par la marque">{c.needsValidation ? 'Oui, la veille de chaque vidéo' : 'Non'}</Fact>
          <Fact label="Contact">{c.contact || 'Non renseigné'}</Fact>
          <Fact label="Consignes">{c.notes || 'Aucune'}</Fact>
        </AutoGrid>
      </Panel>
      <Panel>
        <Text variant="h2">Prochaine publication</Text>
        {next ? (
          <PublicationRow
            first
            showDate
            pub={next}
            brand={c.brand}
            color={brandColor(c, colors.brands)}
            caption={caption(c)}
            onToggle={(d) => setPublicationDone(user!.uid, c.id, next.id, d)}
            onEdit={() => editPublication(c.id, next.id)}
          />
        ) : (
          <Text tone="muted">Tout est publié. Pense à envoyer tes statistiques à la marque.</Text>
        )}
      </Panel>
      <LinkedEvents c={c} />
    </>
  );
}

/** Événements de l'agenda liés à cette collaboration (tournage, rendez-vous…). */
function LinkedEvents({ c }: { c: CollabBundle }) {
  const { events } = useEvents();
  const list = events.filter((e) => e.collabId === c.id);
  return (
    <Panel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Text variant="h2">Événements</Text>
        <Button variant="quiet" label="Ajouter un événement" onPress={() => addEvent({ collabId: c.id })} style={{ minHeight: 36 }} />
      </View>
      {list.length ? (
        <View>
          {list.map((e) => (
            <Pressable
              key={e.id}
              accessibilityRole="button"
              accessibilityHint="Modifier"
              onPress={() => editEvent(e.id)}
              style={({ pressed }) => ({ paddingVertical: 6, opacity: pressed ? 0.6 : 1 })}>
              <Text>
                <Text style={{ fontFamily: fonts.bodySemiBold }}>
                  {formatDay(e.date)}
                  {e.time ? `, ${formatTime(e.time)}` : ''}
                </Text>
                {'  '}
                {eventLabel(e)}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <Text tone="muted">Ajoute ici un tournage, un rendez-vous ou un colis à recevoir pour cette marque.</Text>
      )}
    </Panel>
  );
}

/* ---------- Stratégie ---------- */

function Strategy({ c }: { c: CollabBundle }) {
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const color = brandColor(c, colors.brands);
  const steps = strategySteps(c.publications);
  const days = diffDays(c.startDate, c.endDate) + 1;

  const left = (
    <>
      <Panel>
        <Text variant="h2">L’angle de la campagne</Text>
        <Text>{ANGLES[c.objective](c.brand)}</Text>
        <Text variant="small" tone="muted">
          Horaires proposés : stories entre 19 h et 20 h, reels vers 18 h 30, TikTok vers 20 h 30. Ajuste-les avec les heures où
          ta communauté est en ligne.
        </Text>
        {c.platforms.includes('facebook') ? (
          <Text variant="small" tone="muted">
            Sur Facebook, republie tes reels et partage le lien dans une publication : l’audience y est souvent plus large et plus
            âgée.
          </Text>
        ) : null}
      </Panel>
      <Panel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
          <Text variant="h2">Le déroulé, étape par étape</Text>
          <Text variant="small" tone="muted">
            {plural(c.publications.length, 'publication')} sur {plural(days, 'jour')}
          </Text>
        </View>
        <View>
          {steps.map((step, i) => (
            <TimelineStep key={step.name} index={i} last={i === steps.length - 1} color={color} items={step.items} name={step.name} />
          ))}
        </View>
      </Panel>
    </>
  );

  const right = (
    <>
      <Panel>
        <Text variant="h2">À vérifier</Text>
        <View style={{ gap: 12 }}>
          {checklist(c).map(([k, label]) => (
            <Checkbox key={k} label={label} value={!!c.checks?.[k]} onChange={(v) => setCheck(user!.uid, c.id, k, v)} />
          ))}
        </View>
      </Panel>
      <Panel>
        <Text variant="h2">Ce que tu suis</Text>
        <View style={{ gap: 4 }}>
          {GOALS[c.objective].map((g) => (
            <Text key={g}>• {g}</Text>
          ))}
        </View>
        <Text variant="small" tone="muted">
          Note ces chiffres 3 jours après chaque publication : CollabPlan te le rappelle. Ils serviront au rapport de fin de
          campagne.
        </Text>
      </Panel>
    </>
  );

  return (
    <>
      <Columns left={left} right={right} />
      <Text variant="small" tone="muted">
        Stratégie générée à partir de ta fiche. Bientôt, l’IA l’affinera avec tes statistiques et le brief complet de la marque.
      </Text>
    </>
  );
}

function TimelineStep({
  index,
  last,
  color,
  name,
  items,
}: {
  index: number;
  last: boolean;
  color: string;
  name: string;
  items: Publication[];
}) {
  const { colors } = useAppTheme();
  const done = items.every((x) => x.done);
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ width: 22, alignItems: 'center' }}>
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            borderWidth: 2,
            borderColor: color,
            backgroundColor: done ? color : colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text style={{ fontFamily: fonts.displayHeavy, fontSize: 11, lineHeight: 14, color: done ? colors.surface : color }}>
            {index + 1}
          </Text>
        </View>
        {last ? null : <View style={{ flex: 1, width: 2, backgroundColor: colors.line }} />}
      </View>
      <View style={{ flex: 1, minWidth: 0, paddingBottom: last ? 0 : 18, gap: 2 }}>
        <Text variant="h3">{name}</Text>
        <Text variant="small" tone="muted">
          {items.map((x) => `${TYPE_LABELS[x.type]} le ${formatDay(x.scheduledDate)} à ${formatTime(x.scheduledTime)}`).join(', ')}
        </Text>
        <Text>{items[0].idea}</Text>
      </View>
    </View>
  );
}

/* ---------- Planning ---------- */

function Planning({ c }: { c: CollabBundle }) {
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const done = c.publications.filter((p) => p.done).length;
  const cap = caption(c);

  return (
    <>
      <Panel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
          <View style={{ gap: 2 }}>
            <Text variant="h2">Toutes les publications</Text>
            <Text variant="small" tone="muted">
              {done} sur {c.publications.length} publiées
            </Text>
          </View>
          <Button label="Ajouter une publication" onPress={() => addPublication({ collabId: c.id })} style={{ minHeight: 38 }} />
        </View>
        {c.publications.length ? null : (
          <Text tone="muted">Aucune publication. Ajoute la première avec le bouton ci-dessus.</Text>
        )}
        <View>
          {c.publications.map((p, i) => (
            <PublicationRow
              key={p.id}
              first={i === 0}
              showDate
              pub={p}
              brand={c.brand}
              color={brandColor(c, colors.brands)}
              caption={cap}
              onToggle={(d) => setPublicationDone(user!.uid, c.id, p.id, d)}
              onEdit={() => editPublication(c.id, p.id)}
            />
          ))}
        </View>
      </Panel>
      {c.counts.story ? (
        <Panel>
          <ComingSoon phase={6}>Suivi du temps de story : détail de chaque story, durée réelle, répartition du temps restant.</ComingSoon>
        </Panel>
      ) : null}
    </>
  );
}
