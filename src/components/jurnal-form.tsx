/**
 * Form jurnal yang dipakai halaman tambah & edit (dikembangkan dari Acara 10 & 12).
 */
import * as Location from 'expo-location';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useHeaderHeight } from 'expo-router/react-navigation';

import { Button, Field, Notice } from '@/components/ui';
import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';
import { parseCoordinates, type JurnalInput } from '@/lib/jurnal';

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

  // Ambil koordinat GPS saat ini (sama seperti getCoordinates di Acara 10)
  async function getCoordinates() {
    setError('');
    setLocating(true);
    try {
      if (!(await Location.hasServicesEnabledAsync())) {
        setError('GPS mati. Aktifkan layanan lokasi lalu coba lagi.');
        return;
      }
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Izin lokasi ditolak. Isi koordinat secara manual.');
        return;
      }
      let loc: Location.LocationObject | null = null;
      try {
        loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      } catch {
        // Fallback jika GPS lemah / emulator
        loc = await Location.getLastKnownPositionAsync({});
      }
      if (!loc) {
        setError('Lokasi belum didapat. Tunggu sinyal GPS lalu coba lagi.');
        return;
      }
      setCoordinates(`${loc.coords.latitude.toFixed(6)},${loc.coords.longitude.toFixed(6)}`);
      setAccuration(loc.coords.accuracy != null ? `${loc.coords.accuracy.toFixed(1)} m` : '-');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLocating(false);
    }
  }

  async function handleSubmit() {
    if (!title.trim()) {
      setError('Isi judul catatan.');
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
        <Field label="Judul" value={title} onChangeText={setTitle} placeholder="Contoh: Kipo hangat di Pasar Legi" />
        <Field
          label="Catatan"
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
