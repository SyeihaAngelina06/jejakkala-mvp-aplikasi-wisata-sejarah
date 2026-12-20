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
      submitLabel="Simpan catatan"
      onSubmit={async (data) => {
        if (!user) return;
        await createJurnal(user.uid, data);
        Alert.alert('Tersimpan', 'Catatan perjalanan ditambahkan ke jurnal.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }}
    />
  );
}
