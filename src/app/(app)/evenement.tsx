import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { useCollaborations } from '@/data/collaborations';
import { deleteEvent, saveEvent, useEvents } from '@/data/events';
import { useNotifications } from '@/data/notifications';
import { collabPhase } from '@/domain/collaboration';
import { isISODate, todayISO } from '@/domain/dates';
import { buildEvent, emptyEventForm, eventToForm, validateEventForm, type EventForm } from '@/domain/events';
import { EVENT_CATEGORIES, EVENT_CATEGORY_LABELS, EVENT_REMINDS, EVENT_REMIND_LABELS } from '@/domain/types';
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

const CATEGORY_OPTIONS = EVENT_CATEGORIES.map((k) => ({ key: k, label: EVENT_CATEGORY_LABELS[k] }));
const NONE = '__none__';
const close = () => (router.canGoBack() ? router.back() : router.replace('/agenda'));

/** Événement libre de l'agenda. Paramètres : `id` (modification), ou `date` et `collabId` (ajout). */
export default function EvenementScreen() {
  const params = useLocalSearchParams<{ id?: string; date?: string; collabId?: string }>();
  const { events, loading } = useEvents();
  const event = events.find((e) => e.id === params.id);

  if (loading) return <Screen><ActivityIndicator style={{ marginTop: 24 }} /></Screen>;
  if (params.id && !event) {
    return (
      <Screen maxWidth={640}>
        <PageHead title="Événement introuvable" actions={<Button label="Fermer" variant="quiet" onPress={close} />} />
        <Text tone="muted">Il a peut-être été supprimé.</Text>
      </Screen>
    );
  }
  const date = params.date && isISODate(params.date) ? params.date : todayISO();
  return <Editor id={event?.id ?? null} initial={event ? eventToForm(event) : emptyEventForm(date, params.collabId ?? null)} />;
}

function Editor({ id, initial }: { id: string | null; initial: EventForm }) {
  const { user } = useAuth();
  const { collabs } = useCollaborations();
  const { status } = useNotifications();
  const today = todayISO();
  const [form, setForm] = useState<EventForm>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const set = <K extends keyof EventForm>(k: K, v: EventForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  // Collaborations proposées : en cours et à venir, plus celle déjà liée.
  const linkable = collabs.filter((c) => collabPhase(c, today) !== 'done' || c.id === form.collabId);
  const remindOptions = EVENT_REMINDS.filter((r) => !(form.allDay && r === '1h')).map((r) => ({
    key: r,
    label: form.allDay && r === 'at' ? 'Le jour même à 9 h' : EVENT_REMIND_LABELS[r],
  }));

  async function submit() {
    const invalid = validateEventForm(form);
    if (invalid) {
      setError(invalid);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await saveEvent(user!.uid, id, buildEvent(form));
      close();
    } catch {
      setError("L'événement n'a pas pu être enregistré. Vérifie ta connexion et réessaie.");
      setSaving(false);
    }
  }

  async function remove() {
    if (!id) return;
    setSaving(true);
    try {
      await deleteEvent(user!.uid, id);
      setConfirm(false);
      close();
    } catch {
      setConfirm(false);
      setSaving(false);
      setError("L'événement n'a pas pu être supprimé. Vérifie ta connexion et réessaie.");
    }
  }

  return (
    <Screen maxWidth={640}>
      <PageHead title={id ? "Modifier l'événement" : 'Ajouter un événement'} actions={<Button label="Fermer" variant="quiet" onPress={close} />} />
      <Text tone="muted" style={{ marginTop: -12 }}>
        Un tournage, un rendez-vous avec une marque, un colis à recevoir… Il s’affiche dans ton agenda avec un rappel.
      </Text>

      <Panel>
        <TextField label="Titre" value={form.title} onChangeText={(v) => set('title', v)} placeholder="Ex. Tournage reel FitLab" />
        <View style={{ gap: 8 }}>
          <Text variant="label">Type</Text>
          <Chips label="Type" options={CATEGORY_OPTIONS} value={form.category} onChange={(v) => set('category', v)} />
        </View>
      </Panel>

      <Panel>
        <Text variant="h2">Quand</Text>
        <Grid narrowColumns={form.allDay ? 1 : 2}>
          <DateField label="Date" value={form.date} onChange={(v) => v && set('date', v)} />
          {form.allDay ? null : (
            <TextField label="Heure" value={form.time} onChangeText={(v) => set('time', v)} placeholder="10:00" hint="Ex. 10:00 ou 14 h 30" />
          )}
        </Grid>
        <Checkbox label="Toute la journée" value={form.allDay} onChange={(v) => set('allDay', v)} />
        <View style={{ gap: 8 }}>
          <Text variant="label">Rappel</Text>
          <Chips
            label="Rappel"
            options={remindOptions}
            value={form.allDay && form.remind === '1h' ? 'at' : form.remind}
            onChange={(v) => set('remind', v)}
          />
          {status === 'unsupported' ? (
            <Text variant="small" tone="muted">
              Les rappels arrivent en notification sur ton téléphone.
            </Text>
          ) : status !== 'granted' && form.remind !== 'none' ? (
            <Text variant="small" tone="warn">
              Active les rappels depuis l’écran Aujourd’hui pour recevoir la notification.
            </Text>
          ) : null}
        </View>
      </Panel>

      <Panel>
        <Text variant="h2">Détails</Text>
        {linkable.length ? (
          <View style={{ gap: 8 }}>
            <Text variant="label">Collaboration liée</Text>
            <Chips
              label="Collaboration liée"
              options={[{ key: NONE, label: 'Aucune' }, ...linkable.map((c) => ({ key: c.id, label: c.brand }))]}
              value={form.collabId ?? NONE}
              onChange={(v) => set('collabId', v === NONE ? null : v)}
            />
          </View>
        ) : null}
        <TextField
          label="Note"
          value={form.note}
          onChangeText={(v) => set('note', v)}
          placeholder="Adresse, matériel à prévoir, contact…"
          multiline
          style={{ minHeight: 80, textAlignVertical: 'top' }}
        />
      </Panel>

      <FormError message={error} />
      <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
        {id ? <Button variant="quiet" label="Supprimer l'événement" onPress={() => setConfirm(true)} /> : <View />}
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <Button label="Annuler" variant="quiet" onPress={close} />
          <Button label={id ? 'Enregistrer' : "Ajouter à l'agenda"} onPress={submit} loading={saving && !confirm} />
        </View>
      </View>

      <ConfirmDialog
        visible={confirm}
        title="Supprimer cet événement ?"
        message="Il sera retiré de ton agenda, avec son rappel."
        confirmLabel="Supprimer"
        busy={saving}
        onCancel={() => setConfirm(false)}
        onConfirm={remove}
      />
    </Screen>
  );
}
