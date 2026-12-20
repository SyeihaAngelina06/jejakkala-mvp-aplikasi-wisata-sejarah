import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button, Field, Notice, Txt } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { authErrorMessage, useAuth } from '@/lib/auth-context';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email || !password) {
      setError('Isi email dan kata sandi.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await signIn(email, password);
      // Setelah login, guard di _layout otomatis membuka halaman tab
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell subtitle="Masuk untuk melanjutkan perjalanan">
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="nama@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <Field
        label="Kata sandi"
        value={password}
        onChangeText={setPassword}
        placeholder="Minimal 6 karakter"
        secureTextEntry
        autoComplete="password"
        textContentType="password"
        onSubmitEditing={handleLogin}
      />
      <Button title="Masuk" icon="right-to-bracket" onPress={handleLogin} loading={loading} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: Spacing.one }}>
        <Txt variant="small">Belum punya akun?</Txt>
        <Link href="/register" replace>
          <Txt variant="label" color={Colors.prada}>
            Daftar
          </Txt>
        </Link>
      </View>
    </AuthShell>
  );
}
