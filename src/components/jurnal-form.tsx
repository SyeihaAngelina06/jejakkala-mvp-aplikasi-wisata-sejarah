/**
 * Form Buku Jejak (data jurnal/{uid}) untuk halaman tambah & edit (dikembangkan dari Acara 10 & 12).
 */
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useHeaderHeight } from 'expo-router/react-navigation';

import { Button, Field, Notice } from '@/components/ui';
import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';
import { parseCoordinates, type JurnalInput } from '@/lib/jurnal';
import { getPositionOnce } from '@/lib/location';

export function JurnalForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<JurnalInput>;
  submitLabel: string;
  onSubmit: (data: JurnalInput) => Promise<void>;
}) {
  const headerHeight = useHeaderHeight();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [coordinates, setCoordinates] = useState(initial?.coordinates ?? '');
  const [accuration, setAccuration] = useState(initial?.accuration ?? '');
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Ambil koordinat GPS saat ini lewat fungsi bersama (timeout 8 detik, fallback posisi terakhir)
  async function getCoordinates() {
    setError('');
    setLocating(true);
    const res = await getPositionOnce();
    setLocating(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setCoordinates(`${res.lat.toFixed(6)},${res.lng.toFixed(6)}`);
    setAccuration(res.accuracy != null ? `${res.accuracy.toFixed(1)} m` : '-');
  }

  async function handleSubmit() {
    if (!title.trim()) {
      setError('Isi dulu apa yang kamu temukan.');
      return;
    }
    if (!parseCoordinates(coordinates)) {
      setError('Koordinat harus berformat lat,lng, contoh -7.829400,110.398200');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSubmit({ title: title.trim(), note: note.trim(), coordinates: coordinates.trim(), accuration: accuration.trim() });
    } catch (e) {
      setError(`Gagal menyimpan: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.malam }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={headerHeight}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {error ? <Notice tone="error">{error}</Notice> : null}
        <Field label="Apa yang kamu temukan?" value={title} onChangeText={setTitle} placeholder="Contoh: Kipo hangat di Pasar Legi" />
        <Field
          label="Ceritakan jejakmu"
          value={note}
          onChangeText={setNote}
          placeholder="Apa yang kamu lihat, dengar, atau cicipi?"
          multiline
        />
        <Field
          label="Koordinat"
          value={coordinates}
          onChangeText={setCoordinates}
          placeholder="-7.829400,110.398200"
          keyboardType="numbers-and-punctuation"
          autoCapitalize="none"
        />
        <Field label="Akurasi" value={accuration} onChangeText={setAccuration} placeholder="Contoh: 5.0 m" />
        <View style={{ gap: Spacing.two }}>
          <Button title="Ambil lokasi sekarang" icon="location-crosshairs" variant="ghost" onPress={getCoordinates} loading={locating} />
          <Button title={submitLabel} icon="floppy-disk" onPress={handleSubmit} loading={saving} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: Spacing.four,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
});
