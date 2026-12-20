import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Notice, Txt } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';

/** Tampil jika file .env belum diisi konfigurasi Firebase */
export function SetupScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Txt variant="title">Konfigurasi Firebase belum diisi</Txt>
        <Notice>
          Aplikasi butuh kunci Firebase agar bisa login dan membaca data quest.
        </Notice>
        <View style={{ gap: Spacing.two }}>
          <Txt>1. Salin file .env.example menjadi .env di folder proyek.</Txt>
          <Txt>2. Isi nilai EXPO_PUBLIC_FIREBASE_... dari Firebase Console, Project settings, Your apps.</Txt>
          <Txt>3. Hentikan lalu jalankan ulang npx expo start.</Txt>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.malam },
  content: { padding: Spacing.four, gap: Spacing.four },
});
