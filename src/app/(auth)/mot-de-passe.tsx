import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { authErrorMessage } from '@/domain/auth-errors';
import { AuthHeader, FormError } from '@/ui/AuthHeader';
import { Button } from '@/ui/Button';
import { Panel, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';

export default function MotDePasse() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!email.trim()) {
      setError('Saisis ton email.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (e) {
      setError(authErrorMessage((e as { code?: string }).code));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen maxWidth={440}>
      <AuthHeader title="Mot de passe oublié" subtitle="On t'envoie un lien pour en choisir un nouveau." />
      {sent ? (
        <Panel>
          <Text variant="h3">Email envoyé</Text>
          <Text tone="muted">Ouvre le lien reçu à {email.trim()}, puis reviens te connecter. Pense à regarder tes spams.</Text>
        </Panel>
      ) : (
        <View style={{ gap: 16 }}>
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onSubmitEditing={submit}
          />
          <FormError message={error} />
          <Button label="Envoyer le lien" onPress={submit} loading={loading} />
        </View>
      )}
      <Button label="Retour à la connexion" variant="quiet" onPress={() => router.replace('/connexion')} />
    </Screen>
  );
}
