import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useAuth } from '@/auth/AuthProvider';
import {
  addPayment,
  deletePayment,
  setCheck,
  setPublicationDone,
  useCollaboration,
  type CollabBundle,
} from '@/data/collaborations';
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
import { diffDays, formatDay, formatLong, formatShort, todayISO } from '@/domain/dates';
import { capitalize, formatDH, formatDuration, formatTime } from '@/domain/format';
import {
  buildPayment,
  emptyPaymentForm,
  needsRelance,
  paidPercent,
  paymentAddedMessage,
  paymentsNewestFirst,
  relanceMessage,
  validatePaymentForm,
  type PaymentForm,
} from '@/domain/payments';
import { CONTENT_TYPES, TYPE_LABELS, type Payment, type Publication } from '@/domain/types';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { FormError } from '@/ui/AuthHeader';
import { Button } from '@/ui/Button';
import { Checkbox } from '@/ui/Checkbox';
import { Columns } from '@/ui/Columns';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { DateField } from '@/ui/DateField';
import { AutoGrid } from '@/ui/Grid';
import { InvoiceTab } from '@/ui/InvoiceTab';
import { PayPill, Pill } from '@/ui/Pill';
import { PayBar, MoneyFigure } from '@/ui/PayBar';
import { CopyButton, PublicationRow } from '@/ui/PublicationRow';
import { Panel, Screen } from '@/ui/Screen';
import { ReportTab } from '@/ui/ReportTab';
import { StoryPanels } from '@/ui/StoryPanels';
import { StoryRing } from '@/ui/StoryRing';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';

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
  // Suit l'onglet demandé quand la fiche est rouverte depuis un autre écran (Finances, Aujourd'hui).
  const [seenTab, setSeenTab] = useState(params.tab);
  if (params.tab !== seenTab) {
    setSeenTab(params.tab);
    if (isTab(params.tab)) setTab(params.tab);
  }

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
          {tab === 'paiements' ? <Payments c={collab} /> : null}
          {tab === 'rapport' ? <ReportTabView c={collab} /> : null}
          {tab === 'facture' ? <InvoiceTab c={collab} /> : null}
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
      <StoryPanels c={c} color={brandColor(c, colors.brands)} />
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
    </>
  );
}

/* ---------- Paiements ---------- */

function Payments({ c }: { c: CollabBundle }) {
  const { colors } = useAppTheme();
  const today = todayISO();
  const p = payInfo(c, c.payments, today);
  const pct = paidPercent(c.budget, p.paid);
  const relance = needsRelance(c, p, today) ? relanceMessage(c, p) : null;

  return (
    <>
      <Panel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <Text variant="h2">Suivi du paiement</Text>
          <PayPill status={p.status} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <MoneyFigure label="Budget" value={formatDH(c.budget)} />
          <MoneyFigure label="Déjà payé" value={formatDH(p.paid)} tone="ok" />
          <MoneyFigure label="Reste à payer" value={formatDH(p.rest)} tone={p.status === 'late' ? 'bad' : undefined} />
        </View>
        <PayBar percent={pct} />
        <Text variant="small" tone="muted">
          {pct} % reçu{c.dueDate ? `. Date limite : ${formatLong(c.dueDate)}.` : '.'}
        </Text>
      </Panel>
      {relance ? (
        <Panel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <Text variant="h2">Message de relance</Text>
            <CopyButton text={relance} label="Copier le message" doneLabel="Message copié" />
          </View>
          <View style={{ backgroundColor: colors.tint, borderRadius: 10, padding: 14 }}>
            <Text selectable>{relance}</Text>
          </View>
        </Panel>
      ) : null}
      <PaymentsHistory c={c} rest={p.rest} />
    </>
  );
}

function PaymentsHistory({ c, rest }: { c: CollabBundle; rest: number }) {
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const [form, setForm] = useState<PaymentForm>(() => emptyPaymentForm(todayISO()));
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<Payment | null>(null);
  const [deleting, setDeleting] = useState(false);
  const set = (patch: Partial<PaymentForm>) => {
    setForm((f) => ({ ...f, ...patch }));
    setError(null);
    setDone(null);
  };

  const submit = async () => {
    const err = validatePaymentForm(form);
    if (err) return setError(err);
    const payment = buildPayment(form);
    setBusy(true);
    try {
      await addPayment(user!.uid, c.id, payment);
      setDone(paymentAddedMessage(c, [...c.payments, payment], payment.amount, todayISO()));
      setForm(emptyPaymentForm(todayISO()));
    } catch {
      setError("Le paiement n'a pas pu être enregistré. Réessaie.");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deletePayment(user!.uid, c.id, toDelete.id);
      setToDelete(null);
    } catch {
      setError("Le paiement n'a pas pu être supprimé. Réessaie.");
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Panel>
      <Text variant="h2">Paiements reçus</Text>
      {c.payments.length ? (
        <View>
          {paymentsNewestFirst(c.payments).map((x, i) => (
            <View
              key={x.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                paddingVertical: 10,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: colors.line,
              }}>
              <Text style={{ flex: 1 }}>
                {capitalize(formatLong(x.paidOn))}
                {x.note ? `, ${x.note}` : ''}
              </Text>
              <Text variant="label" style={{ fontVariant: ['tabular-nums'] }}>
                {formatDH(x.amount)}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Supprimer le paiement de ${formatDH(x.amount)} du ${formatLong(x.paidOn)}`}
                onPress={() => setToDelete(x)}
                hitSlop={8}
                style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, padding: 4 })}>
                <Svg width={16} height={16} viewBox="0 0 24 24">
                  <Path d="M6 6l12 12M18 6L6 18" fill="none" stroke={colors.muted} strokeWidth={2} strokeLinecap="round" />
                </Svg>
              </Pressable>
            </View>
          ))}
        </View>
      ) : (
        <Text tone="muted">Aucun paiement reçu pour l’instant.</Text>
      )}
      <View style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 14, gap: 12 }}>
        <AutoGrid min={180} gap={12}>
          <TextField
            label="Montant (DH)"
            value={form.amount}
            onChangeText={(amount) => set({ amount })}
            keyboardType="decimal-pad"
            placeholder={rest ? String(rest) : ''}
          />
          <DateField label="Date" value={form.paidOn} onChange={(d) => set({ paidOn: d ?? todayISO() })} />
        </AutoGrid>
        <TextField label="Note" value={form.note} onChangeText={(note) => set({ note })} placeholder="Ex. virement, solde" />
        <FormError message={error} />
        {done ? (
          <Text tone="ok" accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodySemiBold }}>
            {done}
          </Text>
        ) : null}
        <Button label="Ajouter le paiement" onPress={submit} loading={busy} style={{ alignSelf: 'flex-start' }} />
      </View>
      <ConfirmDialog
        visible={!!toDelete}
        title="Supprimer ce paiement ?"
        message={toDelete ? `${formatDH(toDelete.amount)} reçus le ${formatLong(toDelete.paidOn)}. Le reste à payer sera recalculé.` : ''}
        confirmLabel="Supprimer"
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        busy={deleting}
      />
    </Panel>
  );
}

function ReportTabView({ c }: { c: CollabBundle }) {
  const { colors } = useAppTheme();
  return <ReportTab c={c} color={brandColor(c, colors.brands)} />;
}
