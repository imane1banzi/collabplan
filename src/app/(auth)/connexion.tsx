import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { authErrorMessage } from '@/domain/auth-errors';
import { AuthHeader, FormError } from '@/ui/AuthHeader';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { TextField, type TextFieldRef } from '@/ui/TextField';

export default function Connexion() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const passwordRef = useRef<TextFieldRef>(null);

  async function submit() {
    if (!email.trim() || !password) {
      setError('Saisis ton email et ton mot de passe.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await signIn(email, password);
    } catch (e) {
      setError(authErrorMessage((e as { code?: string }).code));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen maxWidth={440}>
      <AuthHeader title="Connexion" subtitle="Retrouve tes collaborations, ton agenda et tes paiements." />
      <View style={{ gap: 16 }}>
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <TextField
          ref={passwordRef}
          label="Mot de passe"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        <FormError message={error} />
        <Button label="Se connecter" onPress={submit} loading={loading} />
        <Button label="Mot de passe oublié ?" variant="link" onPress={() => router.push('/mot-de-passe')} />
      </View>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        <Text tone="muted">Pas encore de compte ?</Text>
        <Button label="Créer un compte" variant="link" onPress={() => router.replace('/inscription')} />
      </View>
    </Screen>
  );
}
