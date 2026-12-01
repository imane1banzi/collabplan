import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { deletePublication, savePublication, useCollaborations } from '@/data/collaborations';
import { collabPhase } from '@/domain/collaboration';
import { formatShort, isISODate, todayISO } from '@/domain/dates';
import {
  buildPubFields,
  changePubType,
  emptyPubForm,
  outsideCampaign,
  PHASE_SUGGESTIONS,
  pubToForm,
  validatePubForm,
  type PubForm,
} from '@/domain/publication-form';
import { CONTENT_TYPES, TYPE_LABELS } from '@/domain/types';
import { FormError } from '@/ui/AuthHeader';
import { Button } from '@/ui/Button';
import { Chips } from '@/ui/Chips';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { DateField } from '@/ui/DateField';
import { Grid } from '@/ui/Grid';
import { PageHead } from '@/ui/PageHead';
import { Panel, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';

const TYPE_OPTIONS = CONTENT_TYPES.map((k) => ({ key: k, label: TYPE_LABELS[k] }));
const close = () => (router.canGoBack() ? router.back() : router.replace('/agenda'));

/**
 * Ajout ou modification d'une publication.
 * Paramètres : `collabId` et `pubId` (modification), ou `collabId` et/ou `date` (ajout).
 */
export default function PublicationScreen() {
  const params = useLocalSearchParams<{ collabId?: string; pubId?: string; date?: string }>();
  const { collabs, loading } = useCollaborations();
  const collab = collabs.find((c) => c.id === params.collabId);
  const pub = collab?.publications.find((p) => p.id === params.pubId);

  if (loading) return <Screen><ActivityIndicator style={{ marginTop: 24 }} /></Screen>;
  if (params.pubId && !pub) {
    return (
      <Screen maxWidth={640}>
        <PageHead title="Publication introuvable" actions={<Button label="Fermer" variant="quiet" onPress={close} />} />
        <Text tone="muted">Elle a peut-être été supprimée.</Text>
      </Screen>
    );
  }

  const defaultDate = params.date && isISODate(params.date) ? params.date : collab && todayISO() < collab.startDate ? collab.startDate : todayISO();
  const initial = pub && collab ? pubToForm(pub, collab.id) : emptyPubForm(defaultDate, collab?.id ?? null);
  return <Editor initial={initial} pubId={pub?.id ?? null} />;
}

function Editor({ initial, pubId }: { initial: PubForm; pubId: string | null }) {
  const { user } = useAuth();
  const { collabs } = useCollaborations();
  const today = todayISO();
  const [form, setForm] = useState<PubForm>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const collab = collabs.find((c) => c.id === form.collabId);
  const existing = collab?.publications.find((p) => p.id === pubId);
  const set = <K extends keyof PubForm>(k: K, v: PubForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  // Pour un ajout : on propose d'abord les collaborations en cours et à venir.
  const choices = [...collabs].sort(
    (a, b) => Number(collabPhase(a, today) === 'done') - Number(collabPhase(b, today) === 'done') || a.startDate.localeCompare(b.startDate),
  );

  async function submit() {
    const invalid = validatePubForm(form);
    if (invalid || !collab) {
      setError(invalid ?? 'Choisis la collaboration.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await savePublication(user!.uid, collab, pubId, buildPubFields(form, existing));
      close();
    } catch {
      setError("La publication n'a pas pu être enregistrée. Vérifie ta connexion et réessaie.");
      setSaving(false);
    }
  }

  async function remove() {
    if (!collab || !pubId) return;
    setSaving(true);
    try {
      await deletePublication(user!.uid, collab, pubId);
      setConfirm(false);
      close();
    } catch {
      setConfirm(false);
      setSaving(false);
      setError("La publication n'a pas pu être supprimée. Vérifie ta connexion et réessaie.");
    }
  }

  return (
    <Screen maxWidth={640}>
      <PageHead
        kicker={pubId && collab ? collab.brand : undefined}
        title={pubId ? 'Modifier la publication' : 'Ajouter une publication'}
        actions={<Button label="Fermer" variant="quiet" onPress={close} />}
      />

      {!pubId ? (
        <Panel>
          <Text variant="h2">La collaboration</Text>
          {choices.length ? (
            <Chips
              label="Collaboration"
              options={choices.map((c) => ({ key: c.id, label: c.brand }))}
              value={form.collabId ?? ''}
              onChange={(id) => set('collabId', id)}
            />
          ) : (
            <Text tone="muted">Crée d’abord une collaboration pour y ajouter des publications.</Text>
          )}
        </Panel>
      ) : null}

      <Panel>
        <Text variant="h2">La publication</Text>
        <View style={{ gap: 8 }}>
          <Text variant="label">Type</Text>
          <Chips label="Type" options={TYPE_OPTIONS} value={form.type} onChange={(t) => setForm((f) => changePubType(f, t))} />
        </View>
        <Grid narrowColumns={2}>
          <DateField label="Date" value={form.date} onChange={(v) => v && set('date', v)} />
          <TextField label="Heure" value={form.time} onChangeText={(v) => set('time', v)} placeholder="19:00" hint="Ex. 19:00 ou 19 h 30" />
        </Grid>
        {collab && outsideCampaign(form.date, collab) ? (
          <Text variant="small" tone="warn">
            Cette date est en dehors de la campagne (du {formatShort(collab.startDate)} au {formatShort(collab.endDate)}).
          </Text>
        ) : null}
        {form.type === 'story' ? (
          <TextField
            label="Durée prévue (secondes)"
            value={form.seconds}
            onChangeText={(v) => set('seconds', v)}
            keyboardType="number-pad"
            hint="Elle compte dans le temps de story engagé."
          />
        ) : null}
      </Panel>

      <Panel>
        <Text variant="h2">Le contenu</Text>
        <TextField label="Étape" value={form.phase} onChangeText={(v) => set('phase', v)} placeholder="Complément" />
        <Chips
          label="Étapes proposées"
          options={PHASE_SUGGESTIONS.map((p) => ({ key: p, label: p }))}
          value={form.phase}
          onChange={(p) => set('phase', p)}
        />
        <TextField
          label="Idée de contenu"
          value={form.idea}
          onChangeText={(v) => set('idea', v)}
          placeholder="Ce que tu vas montrer, l’accroche, le message…"
          multiline
          style={{ minHeight: 90, textAlignVertical: 'top' }}
        />
      </Panel>

      <FormError message={error} />
      <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
        {pubId ? <Button variant="quiet" label="Supprimer la publication" onPress={() => setConfirm(true)} /> : <View />}
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <Button label="Annuler" variant="quiet" onPress={close} />
          <Button label={pubId ? 'Enregistrer' : 'Ajouter au planning'} onPress={submit} loading={saving && !confirm} />
        </View>
      </View>

      <ConfirmDialog
        visible={confirm}
        title="Supprimer cette publication ?"
        message={`Elle sera retirée du planning${collab ? ` de ${collab.brand}` : ''}, de l’agenda et des rappels. Ses statistiques seront perdues.`}
        confirmLabel="Supprimer"
        busy={saving}
        onCancel={() => setConfirm(false)}
        onConfirm={remove}
      />
    </Screen>
  );
}
