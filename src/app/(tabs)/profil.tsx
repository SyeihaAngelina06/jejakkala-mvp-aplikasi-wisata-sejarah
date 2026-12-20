import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Kepeng, Notice, Txt } from '@/components/ui';
import { BottomTabInset, Colors, Fonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { completedCount, useQuests, useUserProfile } from '@/hooks/use-firebase-data';
import { useAuth } from '@/lib/auth-context';

const CHAPTER_ID = 'kotagede';

export default function ProfilScreen() {
  const { user, signOut } = useAuth();
  const { data: profile, error } = useUserProfile(user?.uid);
  const { data: quests } = useQuests(CHAPTER_ID);

  const name = profile?.displayName || user?.displayName || 'Penjelajah';
  const earned = profile?.badges ?? {};
  const earnedCount = Object.keys(earned).length;
  const done = completedCount(profile, CHAPTER_ID);

  function confirmSignOut() {
    Alert.alert('Keluar dari akun?', 'Progres tetap tersimpan dan muncul lagi saat kamu masuk.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: () => signOut() },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.identity}>
          <Txt variant="title" accessibilityRole="header">
            {name}
          </Txt>
          <Txt variant="small">{user?.email}</Txt>
        </View>

        {error ? <Notice tone="error">Gagal membaca profil: {error}</Notice> : null}

        {/* Poin sebagai angka besar di atas garis emas, dengan dua statistik pendukung */}
        <View style={styles.score}>
          <Txt style={styles.points} accessibilityLabel={`${profile?.points ?? 0} poin`}>
            {profile?.points ?? 0}
          </Txt>
          <Txt variant="label" color={Colors.prada}>
            poin terkumpul
          </Txt>
          <View style={styles.rule} />
          <View style={styles.stats}>
            <Stat value={`${done}/${quests.length || 4}`} label="misi Kotagede" />
            <Stat value={`${earnedCount}`} label="lencana kepeng" />
          </View>
        </View>

        <View style={{ gap: Spacing.three }}>
          <View style={{ gap: Spacing.one }}>
            <Txt variant="heading">Koleksi lencana</Txt>
            <Txt variant="small">Setiap teka-teki yang terjawab membuka satu kepeng.</Txt>
          </View>

          <View style={styles.grid}>
            {quests.map((q) => {
              const has = !!earned[q.badge.id];
              return (
                <View
                  key={q.id}
                  style={styles.badgeCell}
                  accessibilityLabel={`${q.badge.name}, ${has ? 'sudah didapat' : `belum didapat, selesaikan misi ${q.name}`}`}>
                  <Kepeng earned={has} size={76} />
                  <Txt variant="label" style={{ textAlign: 'center' }} color={has ? Colors.gading : Colors.wedelTerang}>
                    {q.badge.name}
                  </Txt>
                  <Txt variant="tiny" style={{ textAlign: 'center' }} color={has ? Colors.gadingRedup : Colors.wedelTerang}>
                    {has ? q.badge.description : q.name}
                  </Txt>
                </View>
              );
            })}
          </View>
        </View>

        <Button title="Keluar" icon="right-from-bracket" variant="ghost" onPress={confirmSignOut} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Txt variant="heading">{value}</Txt>
      <Txt variant="tiny">{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.malam },
  scroll: {
    padding: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.five,
    gap: Spacing.five,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  identity: { gap: Spacing.one, paddingTop: Spacing.two },
  score: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.sheet,
    backgroundColor: Colors.jati,
  },
  points: { fontFamily: Fonts.display, fontSize: 64, lineHeight: 72, color: Colors.prada },
  rule: { width: 64, height: 1, backgroundColor: Colors.pradaRedup, marginVertical: Spacing.three },
  stats: { flexDirection: 'row', alignSelf: 'stretch' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.four },
  badgeCell: { width: '50%', alignItems: 'center', gap: Spacing.one, paddingHorizontal: Spacing.two },
});
