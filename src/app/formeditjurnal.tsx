import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert } from 'react-native';

import { JurnalForm } from '@/components/jurnal-form';
import { useAuth } from '@/lib/auth-context';
import { updateJurnal } from '@/lib/jurnal';

/** Form edit: data awal dikirim lewat params dari halaman list (seperti Acara 12) */
export default function FormEditJurnal() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    id: string;
    title: string;
    note: string;
    coordinates: string;
    accuration: string;
  }>();

  return (
    <JurnalForm
      initial={params}
      submitLabel="Simpan perubahan"
      onSubmit={async (data) => {
        if (!user || !params.id) {
          Alert.alert('Gagal', 'Jejak ini tidak ditemukan. Kembali ke Buku Jejak lalu coba lagi.');
          return;
        }
        await updateJurnal(user.uid, params.id, data);
        Alert.alert('Tersimpan', 'Perubahan jejak tersimpan di Buku Jejak.', [{ text: 'OK', onPress: () => router.back() }]);
      }}
    />
  );
}
