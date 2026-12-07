import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { deleteAccount } from '@/data/account';
import { saveProfile, useProfile } from '@/data/profile';
import { authErrorMessage } from '@/domain/auth-errors';
import { formatDH } from '@/domain/format';
import {
  activeNetworks,
  formatCompact,
  formatDecimal,
  formatInt,
  formToProfileUpdate,
  initials,
  profileToForm,
  totalFollowers,
  validateProfileForm,
  type ProfileForm,
} from '@/domain/profile';
import { CONTENT_TYPES, PLATFORM_LABELS, PLATFORMS, TYPE_LABELS, type Profile } from '@/domain/types';
import { useAppTheme, type ThemePreference } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { FormError } from '@/ui/AuthHeader';
import { Button } from '@/ui/Button';
import { Checkbox } from '@/ui/Checkbox';
import { ConfirmDialog } from '@/ui/ConfirmDialog';
import { Grid } from '@/ui/Grid';
import { PageHead } from '@/ui/PageHead';
import { Panel, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';

export default function Profil() {
  const { user } = useAuth();
  const { profile, loading, error } = useProfile(user?.uid, user?.email ?? '');

  return (
    <Screen>
      <PageHead kicker="Profil" title="Ton profil de créateur" />
      {loading || !profile ? (
        error ? <FormError message={error} /> : <ActivityIndicator style={{ marginTop: 24 }} />
      ) : (
        <>
          <Summary profile={profile} />
          <ProfileEditor uid={user!.uid} initial={profile} />
        </>
      )}
      <Appearance />
      <SignOut />
      <DeleteAccount />
    </Screen>
  );
}

function Summary({ profile: p }: { profile: Profile }) {
  const { colors } = useAppTheme();
  const nets = activeNetworks(p);
  const sub = [p.handle, p.niche, p.city].filter(Boolean).join(', ');

  return (
    <Panel>
      <View style={{ flexDirection: 'row', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            width: 84,
            height: 84,
            borderRadius: 42,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.tint,
            borderWidth: 2,
            borderColor: colors.accent,
          }}>
          <Text style={{ fontFamily: fonts.displayHeavy, fontSize: 27, color: colors.accent }}>{initials(p.name) || '?'}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 180, gap: 4 }}>
          <Text variant="h2" style={{ fontSize: 22, lineHeight: 28 }}>
            {p.name || 'Ton nom'}
          </Text>
          {sub ? <Text tone="muted">{sub}</Text> : null}
          <Text>
            <Text style={{ fontFamily: fonts.bodyBold }}>{formatInt(totalFollowers(p))}</Text> abonnés au total
          </Text>
        </View>
      </View>

      {nets.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {nets.map((k) => (
            <View
              key={k}
              style={{ flexGrow: 1, flexBasis: 150, borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14 }}>
              <Text variant="small" tone="muted">
                {PLATFORM_LABELS[k]}
              </Text>
              <Text variant="figure">{formatCompact(p.networks[k].followers)}</Text>
              <Text variant="small" tone="muted">
                {formatDecimal(p.networks[k].engagement)} % d’engagement
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <Text variant="h3">Tes tarifs</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {CONTENT_TYPES.map((k) => (
            <View key={k} style={{ backgroundColor: colors.tint, borderRadius: 8, paddingVertical: 4, paddingHorizontal: 10 }}>
              <Text variant="label">
                {TYPE_LABELS[k]} : {formatDH(p.rates[k])}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Panel>
  );
}

/** Le formulaire part du profil chargé une seule fois, pour ne pas écraser une saisie en cours. */
function ProfileEditor({ uid, initial }: { uid: string; initial: Profile }) {
  const { colors } = useAppTheme();
  const [form, setForm] = useState<ProfileForm>(() => profileToForm(initial));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => {
    setSaved(false);
    setForm({ ...form, [key]: value });
  };
  const setIn = <K extends 'followers' | 'engagement' | 'rates'>(key: K, sub: keyof ProfileForm[K], value: string) =>
    set(key, { ...form[key], [sub]: value });

  async function submit() {
    const invalid = validateProfileForm(form);
    if (invalid) {
      setError(invalid);
      setSaved(false);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await saveProfile(uid, formToProfileUpdate(form));
      setSaved(true);
    } catch {
      setError("Le profil n'a pas pu être enregistré. Vérifie ta connexion et réessaie.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={{ gap: 20 }}>
      <Panel>
        <Text variant="h2">Informations</Text>
        <Grid>
          <TextField label="Nom" value={form.name} onChangeText={(v) => set('name', v)} autoComplete="name" />
          <TextField label="Pseudo" value={form.handle} onChangeText={(v) => set('handle', v)} autoCapitalize="none" placeholder="@ton.pseudo" />
          <TextField label="Thématiques" value={form.niche} onChangeText={(v) => set('niche', v)} placeholder="Beauté, lifestyle…" />
          <TextField label="Ville" value={form.city} onChangeText={(v) => set('city', v)} />
          <TextField
            label="Email pro"
            value={form.email}
            onChangeText={(v) => set('email', v)}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <TextField label="Téléphone" value={form.phone} onChangeText={(v) => set('phone', v)} keyboardType="phone-pad" autoComplete="tel" />
        </Grid>
      </Panel>

      <Panel>
        <Text variant="h2">Tes réseaux</Text>
        <Text variant="small" tone="muted">
          Ces chiffres apparaissent dans tes rapports et aident à fixer tes tarifs.
        </Text>
        {PLATFORMS.map((k) => (
          <View key={k} style={{ gap: 6 }}>
            <Text variant="h3">{PLATFORM_LABELS[k]}</Text>
            <Grid narrowColumns={2} gap={10}>
              <TextField
                label="Abonnés"
                value={form.followers[k]}
                onChangeText={(v) => setIn('followers', k, v)}
                keyboardType="number-pad"
                placeholder="0"
              />
              <TextField
                label="Engagement (%)"
                value={form.engagement[k]}
                onChangeText={(v) => setIn('engagement', k, v)}
                keyboardType="decimal-pad"
                placeholder="0"
              />
            </Grid>
          </View>
        ))}
      </Panel>

      <Panel>
        <Text variant="h2">Tes tarifs (DH)</Text>
        <Grid columns={4} narrowColumns={2} gap={10}>
          {CONTENT_TYPES.map((k) => (
            <TextField
              key={k}
              label={TYPE_LABELS[k]}
              value={form.rates[k]}
              onChangeText={(v) => setIn('rates', k, v)}
              keyboardType="number-pad"
              placeholder="0"
            />
          ))}
        </Grid>
        <Text variant="small" tone="muted">
          Quand tu crées une collaboration, CollabPlan calcule un budget conseillé avec ces tarifs.
        </Text>
      </Panel>

      <Panel>
        <Text variant="h2">Facturation</Text>
        <Grid>
          <TextField label="Nom ou raison sociale" value={form.legalName} onChangeText={(v) => set('legalName', v)} />
          <TextField label="ICE" value={form.ice} onChangeText={(v) => set('ice', v)} keyboardType="number-pad" hint="15 chiffres." />
        </Grid>
        <TextField label="Adresse" value={form.address} onChangeText={(v) => set('address', v)} autoComplete="street-address" />
        <TextField label="RIB" value={form.rib} onChangeText={(v) => set('rib', v)} hint="Affiché en pied de tes factures." />
        <Checkbox label="Je facture la TVA (20 %) par défaut" value={form.vatDefault} onChange={(v) => set('vatDefault', v)} />
      </Panel>

      <FormError message={error} />
      {saved ? (
        <View accessibilityLiveRegion="polite" style={{ backgroundColor: colors.okBg, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 }}>
          <Text tone="ok" variant="label">
            Profil enregistré
          </Text>
        </View>
      ) : null}
      <Button label="Enregistrer le profil" onPress={submit} loading={saving} style={{ alignSelf: 'flex-start' }} />
    </View>
  );
}

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Automatique' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
];

function Appearance() {
  const { colors, preference, setPreference } = useAppTheme();
  return (
    <Panel>
      <Text variant="h2">Apparence</Text>
      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: 'row', backgroundColor: colors.tint, borderRadius: 999, padding: 4, alignSelf: 'flex-start' }}>
        {THEME_OPTIONS.map((o) => {
          const active = preference === o.value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              onPress={() => setPreference(o.value)}
              style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: active ? colors.surface : 'transparent' }}>
              <Text style={{ fontFamily: active ? fonts.bodySemiBold : fonts.bodyMedium, color: active ? colors.ink : colors.muted }}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Panel>
  );
}

function SignOut() {
  const { user, signOut } = useAuth();
  const [leaving, setLeaving] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Text variant="small" tone="muted">
        Compte : {user?.email}
      </Text>
      <Button
        label="Se déconnecter"
        variant="quiet"
        loading={leaving}
        style={{ alignSelf: 'flex-start' }}
        onPress={async () => {
          setLeaving(true);
          try {
            await signOut();
          } finally {
            setLeaving(false);
          }
        }}
      />
      <Button label="Politique de confidentialité" variant="link" style={{ alignSelf: 'flex-start' }} onPress={() => router.push('/confidentialite')} />
    </View>
  );
}

/** Suppression définitive du compte et de toutes ses données (exigée par l'App Store et Google Play). */
function DeleteAccount() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    if (busy) return;
    setOpen(false);
    setPassword('');
    setError(null);
  };

  async function confirm() {
    if (!user) return;
    if (!password) {
      setError('Saisis ton mot de passe.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await deleteAccount(user, password);
      // La session se ferme : l'app revient sur l'écran de connexion.
    } catch (e) {
      setError(authErrorMessage((e as { code?: string }).code));
      setBusy(false);
    }
  }

  return (
    <Panel>
      <Text variant="h2">Supprimer ton compte</Text>
      <Text variant="small" tone="muted">
        Tes collaborations, publications, paiements, événements et ton profil sont effacés définitivement. Pense à exporter tes factures avant.
      </Text>
      <Button label="Supprimer mon compte" variant="quiet" style={{ alignSelf: 'flex-start' }} onPress={() => setOpen(true)} />
      <ConfirmDialog
        visible={open}
        title="Supprimer ton compte ?"
        message="Cette action est définitive. Saisis ton mot de passe pour confirmer."
        confirmLabel="Supprimer définitivement"
        onConfirm={confirm}
        onCancel={close}
        busy={busy}>
        <TextField
          label="Mot de passe"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={confirm}
        />
        <FormError message={error} />
      </ConfirmDialog>
    </Panel>
  );
}
