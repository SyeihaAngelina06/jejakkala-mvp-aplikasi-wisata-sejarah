import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button, Field, Notice, Txt } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { authErrorMessage, useAuth } from '@/lib/auth-context';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!name.trim() || !email || !password) {
      setError('Isi nama, email, dan kata sandi.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak sama.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await signUp(name, email, password);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell subtitle="Buat akun penjelajah">
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Field label="Nama penjelajah" value={name} onChangeText={setName} placeholder="Nama yang tampil di profil" autoComplete="name" />
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="nama@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <Field label="Kata sandi" value={password} onChangeText={setPassword} placeholder="Minimal 6 karakter" secureTextEntry autoComplete="new-password" />
      <Field
        label="Ulangi kata sandi"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        placeholder="Ketik ulang kata sandi"
        secureTextEntry
        onSubmitEditing={handleRegister}
      />
      <Button title="Daftar" icon="user-plus" onPress={handleRegister} loading={loading} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: Spacing.one }}>
        <Txt variant="small">Sudah punya akun?</Txt>
        <Link href="/login" replace>
          <Txt variant="label" color={Colors.prada}>
            Masuk
          </Txt>
        </Link>
      </View>
    </AuthShell>
  );
}
