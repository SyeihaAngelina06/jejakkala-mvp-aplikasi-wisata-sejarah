import { useRouter } from 'expo-router';
import { Alert } from 'react-native';

import { JurnalForm } from '@/components/jurnal-form';
import { useAuth } from '@/lib/auth-context';
import { createJurnal } from '@/lib/jurnal';

export default function FormInputJurnal() {
  const router = useRouter();
  const { user } = useAuth();

  return (
    <JurnalForm
      submitLabel="Simpan jejak"
      onSubmit={async (data) => {
        if (!user) return;
        // Sengaja tanpa poin: poin hanya dari misi, agar tidak bisa dikumpulkan dengan spam jejak
        await createJurnal(user.uid, data);
        Alert.alert('Tersimpan', 'Jejak tersimpan di Buku Jejak.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }}
    />
  );
}
