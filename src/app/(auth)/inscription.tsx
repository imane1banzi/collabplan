import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { authErrorMessage, validateSignUp } from '@/domain/auth-errors';
import { AuthHeader, FormError } from '@/ui/AuthHeader';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';

export default function Inscription() {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    const invalid = validateSignUp({ name, email, password, confirm });
    if (invalid) {
      setError(invalid);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await signUp(name, email, password);
    } catch (e) {
      setError(authErrorMessage((e as { code?: string }).code));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen maxWidth={440}>
      <AuthHeader title="Créer ton compte" subtitle="Quelques secondes et tu peux ajouter ta première collaboration." />
      <View style={{ gap: 16 }}>
        <TextField label="Ton nom" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <TextField
          label="Mot de passe"
          hint="6 caractères minimum."
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <TextField
          label="Confirme le mot de passe"
          value={confirm}
          onChangeText={setConfirm}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          onSubmitEditing={submit}
        />
        <FormError message={error} />
        <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
          <Text variant="small" tone="muted">
            En créant ton compte, tu acceptes la
          </Text>
          <Button label="politique de confidentialité" variant="link" onPress={() => router.push('/confidentialite')} />
        </View>
        <Button label="Créer mon compte" onPress={submit} loading={loading} />
      </View>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        <Text tone="muted">Déjà un compte ?</Text>
        <Button label="Se connecter" variant="link" onPress={() => router.replace('/connexion')} />
      </View>
    </Screen>
  );
}
