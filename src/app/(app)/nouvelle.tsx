import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { createCollaboration, deleteCollaboration, updateCollaboration, useCollaborations, type CollabBundle } from '@/data/collaborations';
import { useEvents } from '@/data/events';
import { useProfile } from '@/data/profile';
import { CATEGORIES, estimateBudget, OBJECTIVE_LABELS, plural } from '@/domain/collaboration';
import {
  buildCollabUpdate,
  buildCollaboration,
  collabToForm,
  emptyCollabForm,
  formCounts,
  validateCollabEdit,
  validateCollabForm,
  type CollabForm,
} from '@/domain/collaboration-form';
import { addDays, diffDays, todayISO } from '@/domain/dates';
import { formatDH } from '@/domain/format';
import { OBJECTIVES, PLATFORM_LABELS, PLATFORMS, type ContentType, type Platform } from '@/domain/types';
import { fonts } from '@/theme/tokens';
import { FormError } from '@/ui/AuthHeader';
import { Button } from '@/ui/Button';
import { Checkbox } from '@/ui/Checkbox';
import { Chips } from '@/ui/Chips';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { DateField } from '@/ui/DateField';
import { Grid } from '@/ui/Grid';
import { PageHead } from '@/ui/PageHead';
import { Panel, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';

const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ key: c, label: c }));
const OBJECTIVE_OPTIONS = OBJECTIVES.map((o) => ({ key: o, label: OBJECTIVE_LABELS[o] }));
const COUNT_FIELDS: [ContentType, string][] = [
  ['story', 'Stories'],
  ['reel', 'Reels'],
  ['post', 'Posts'],
  ['tiktok', 'TikToks'],
];

const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Création (`/nouvelle`) ou modification (`/nouvelle?id=…`) d'une collaboration. */
export default function CollaborationFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { collabs, loading } = useCollaborations();
  if (!id) return <CollabEditor existing={null} />;
  const existing = collabs.find((c) => c.id === id);
  if (existing) return <CollabEditor key={existing.id} existing={existing} />;
  return (
    <Screen maxWidth={720}>
      {loading ? (
        <ActivityIndicator style={{ marginTop: 24 }} />
      ) : (
        <>
          <PageHead title="Collaboration introuvable" actions={<Button label="Fermer" variant="quiet" onPress={close} />} />
          <Text tone="muted">Elle a peut-être été supprimée.</Text>
        </>
      )}
    </Screen>
  );
}

function CollabEditor({ existing }: { existing: CollabBundle | null }) {
  const { user } = useAuth();
  const { profile } = useProfile(user?.uid, user?.email ?? '');
  const { collabs } = useCollaborations();
  const { events } = useEvents();
  const editing = !!existing;
  const [form, setForm] = useState<CollabForm>(() => (existing ? collabToForm(existing) : emptyCollabForm(todayISO())));
  const [shift, setShift] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const set = <K extends keyof CollabForm>(key: K, value: CollabForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setCount = (k: ContentType, v: string) => setForm((f) => ({ ...f, counts: { ...f.counts, [k]: v } }));
  const togglePlatform = (p: Platform, on: boolean) =>
    set('platforms', on ? PLATFORMS.filter((x) => x === p || form.platforms.includes(x)) : form.platforms.filter((x) => x !== p));

  const estimate = profile ? estimateBudget(formCounts(form), profile.rates) : 0;
  const hasStories = editing ? existing.publications.some((p) => p.type === 'story') : Number(form.counts.story) > 0;
  const shiftDays = existing && form.startDate ? diffDays(existing.startDate, form.startDate) : 0;
  const toShift = existing ? existing.publications.filter((p) => !p.done).length : 0;

  async function submit() {
    const invalid = editing ? validateCollabEdit(form) : validateCollabForm(form);
    if (invalid) {
      setError(invalid);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      if (existing) {
        await updateCollaboration(user!.uid, existing, buildCollabUpdate(form, hasStories), shift ? shiftDays : 0);
        close();
      } else {
        const nc = buildCollaboration(form, {
          today: todayISO(),
          usedColors: collabs.map((c) => c.colorIndex),
          count: collabs.length,
          vatDefault: profile?.vatDefault ?? false,
        });
        const id = await createCollaboration(user!.uid, nc);
        router.replace({ pathname: '/collaborations/[id]', params: { id, tab: 'strategie' } });
      }
    } catch {
      setError("La collaboration n'a pas pu être enregistrée. Vérifie ta connexion et réessaie.");
      setSaving(false);
    }
  }

  async function remove() {
    if (!existing) return;
    setSaving(true);
    try {
      await deleteCollaboration(
        user!.uid,
        existing,
        events.filter((e) => e.collabId === existing.id).map((e) => e.id),
      );
      setConfirm(false);
      router.replace('/collaborations');
    } catch {
      setConfirm(false);
      setSaving(false);
      setError("La collaboration n'a pas pu être supprimée. Vérifie ta connexion et réessaie.");
    }
  }

  return (
    <Screen maxWidth={720}>
      <PageHead
        kicker={existing?.brand}
        title={editing ? 'Modifier la collaboration' : 'Nouvelle collaboration'}
        actions={<Button label="Fermer" variant="quiet" onPress={close} />}
      />
      {editing ? null : (
        <Text tone="muted" style={{ marginTop: -12 }}>
          Remplis la fiche. CollabPlan prépare la stratégie et place chaque publication dans ton agenda.
        </Text>
      )}

      <Section title="La marque">
        <TextField label="Nom de la marque" value={form.brand} onChangeText={(v) => set('brand', v)} placeholder="Ex. Noor Skincare" autoComplete="off" />
        <Field label="Catégorie">
          <Chips label="Catégorie" options={CATEGORY_OPTIONS} value={form.category} onChange={(v) => set('category', v)} />
        </Field>
        <TextField label="Contact" value={form.contact} onChangeText={(v) => set('contact', v)} placeholder="Nom et email de ton contact" />
      </Section>

      <Section title="La campagne">
        <Field label="Objectif">
          <Chips label="Objectif" options={OBJECTIVE_OPTIONS} value={form.objective} onChange={(v) => set('objective', v)} />
        </Field>
        <Field label="Plateformes">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 10 }}>
            {PLATFORMS.map((p) => (
              <Checkbox key={p} label={PLATFORM_LABELS[p]} value={form.platforms.includes(p)} onChange={(on) => togglePlatform(p, on)} />
            ))}
          </View>
        </Field>
        <Grid narrowColumns={2}>
          <DateField
            label="Début"
            value={form.startDate}
            onChange={(v) =>
              setForm((f) => {
                // En modification, déplacer le début déplace aussi la fin (la durée de la campagne est gardée).
                const delta = existing && v && f.startDate && f.endDate ? diffDays(f.startDate, v) : 0;
                return { ...f, startDate: v ?? '', endDate: delta ? addDays(f.endDate, delta) : f.endDate };
              })
            }
          />
          <DateField label="Fin" value={form.endDate} onChange={(v) => set('endDate', v ?? '')} />
        </Grid>
        {editing && shiftDays && toShift ? (
          <Checkbox
            label={`Décaler les ${plural(toShift, 'publication')} à faire de ${plural(Math.abs(shiftDays), 'jour')} ${shiftDays > 0 ? 'plus tard' : 'plus tôt'}`}
            value={shift}
            onChange={setShift}
          />
        ) : null}
      </Section>

      <Section title="Les contenus demandés">
        {editing ? (
          <Text tone="muted">
            Pour ajouter, déplacer ou supprimer une publication, ouvre l’onglet Planning de la collaboration.
          </Text>
        ) : (
          <Grid columns={4} narrowColumns={2} gap={10}>
            {COUNT_FIELDS.map(([k, label]) => (
              <TextField key={k} label={label} value={form.counts[k]} onChangeText={(v) => setCount(k, v)} keyboardType="number-pad" placeholder="0" />
            ))}
          </Grid>
        )}
        {hasStories ? (
          <>
            <Grid narrowColumns={2}>
              <TextField
                label="Temps de story engagé (minutes)"
                value={form.storyMinutes}
                onChangeText={(v) => set('storyMinutes', v)}
                keyboardType="number-pad"
                placeholder="0"
              />
              <TextField label="Secondes" value={form.storySeconds} onChangeText={(v) => set('storySeconds', v)} keyboardType="number-pad" placeholder="0" />
            </Grid>
            <Text variant="small" tone="muted">
              {editing
                ? 'Le temps engagé au contrat. Les durées de chaque story se règlent dans le planning.'
                : 'Ce temps est réparti entre tes stories. Tu pourras ajuster la durée de chaque story dans le planning.'}
            </Text>
          </>
        ) : null}
      </Section>

      <Section title="Le brief">
        <Grid>
          <TextField label="Code promo" value={form.promoCode} onChangeText={(v) => set('promoCode', v)} placeholder="Ex. NOOR15" autoCapitalize="characters" autoComplete="off" />
          <TextField label="Lien à partager" value={form.link} onChangeText={(v) => set('link', v)} placeholder="Ex. noor.com/serum" autoCapitalize="none" keyboardType="url" />
        </Grid>
        <TextField label="Hashtags et mentions" value={form.hashtags} onChangeText={(v) => set('hashtags', v)} placeholder="#skincare @noorskincare" autoCapitalize="none" />
        <Checkbox label="La marque doit valider les vidéos avant publication" value={form.needsValidation} onChange={(v) => set('needsValidation', v)} />
        <TextField
          label="Consignes de la marque"
          value={form.notes}
          onChangeText={(v) => set('notes', v)}
          placeholder="Ce qu'il faut montrer, ce qu'il faut éviter…"
          multiline
          style={{ minHeight: 80, textAlignVertical: 'top' }}
        />
      </Section>

      <Section title="Le budget">
        <Grid>
          <TextField label="Montant total (DH)" value={form.budget} onChangeText={(v) => set('budget', v)} keyboardType="decimal-pad" placeholder="Ex. 7500" />
          {editing ? (
            <DateField label="Date limite de paiement" value={form.dueDate} onChange={(v) => set('dueDate', v)} clearable />
          ) : (
            <TextField label="Déjà payé (DH)" value={form.paid} onChangeText={(v) => set('paid', v)} keyboardType="decimal-pad" placeholder="0" />
          )}
        </Grid>
        {editing ? null : <DateField label="Date limite de paiement" value={form.dueDate} onChange={(v) => set('dueDate', v)} clearable />}
        {estimate > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <Text variant="small" tone="muted">
              D’après tes tarifs : <Text variant="small" style={{ fontFamily: fonts.bodyBold }}>{formatDH(estimate)}</Text>.
            </Text>
            <Button variant="link" label="Utiliser ce montant" onPress={() => set('budget', String(estimate))} />
          </View>
        ) : profile ? (
          <Text variant="small" tone="muted">
            Renseigne tes tarifs dans ton profil pour obtenir un budget conseillé.
          </Text>
        ) : null}
      </Section>

      <FormError message={error} />
      <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        <Button label="Annuler" variant="quiet" onPress={close} />
        <Button label={editing ? 'Enregistrer' : 'Créer et générer la stratégie'} onPress={submit} loading={saving && !confirm} />
      </View>
      {editing ? null : (
        <Text variant="small" tone="muted" style={{ textAlign: 'right', marginTop: -12 }}>
          {plural(Object.values(formCounts(form)).reduce((a, b) => a + b, 0), 'publication')} à planifier
        </Text>
      )}

      {existing ? (
        <Panel>
          <Text variant="h2">Supprimer la collaboration</Text>
          <Text tone="muted">Le planning, les paiements et les statistiques de cette collaboration seront supprimés.</Text>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button variant="quiet" label="Supprimer la collaboration" onPress={() => setConfirm(true)} />
          </View>
        </Panel>
      ) : null}

      {existing ? (
        <ConfirmDialog
          visible={confirm}
          title={`Supprimer ${existing.brand} ?`}
          message={`${plural(existing.publications.length, 'publication')} et ${plural(existing.payments.length, 'paiement')} seront supprimés définitivement. Les événements liés restent dans ton agenda. Cette action est irréversible.`}
          confirmLabel="Supprimer définitivement"
          busy={saving}
          onCancel={() => setConfirm(false)}
          onConfirm={remove}
        />
      ) : null}
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Panel>
      <Text variant="h2" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </Panel>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text variant="label">{label}</Text>
      {children}
    </View>
  );
}
