import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Notice, Txt } from '@/components/ui';
import { BottomTabInset, Colors, Fonts, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { completedCount, useChapters, useUserProfile } from '@/hooks/use-firebase-data';
import { useAuth } from '@/lib/auth-context';
import type { Chapter } from '@/lib/types';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { data: chapters, loading, error } = useChapters();
  const { data: profile } = useUserProfile(user?.uid);

  const name = profile?.displayName || user?.displayName || 'Penjelajah';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.greeting}>
          <Txt variant="small">Sugeng rawuh,</Txt>
          <Txt variant="title" numberOfLines={1}>
            {name}
          </Txt>
          <View style={styles.pointsChip}>
            <FontAwesome6 name="coins" size={13} color={Colors.prada} />
            <Txt variant="label" color={Colors.prada}>
              {profile?.points ?? 0} poin
            </Txt>
          </View>
        </View>

        <View style={{ gap: Spacing.one }}>
          <Txt variant="heading" accessibilityRole="header">
            Peta perjalanan
          </Txt>
          <Txt variant="small">Selesaikan satu chapter untuk membuka kawasan berikutnya.</Txt>
        </View>

        {loading ? <ActivityIndicator color={Colors.prada} style={{ marginTop: Spacing.five }} /> : null}
        {error ? <Notice tone="error">Gagal membaca data chapter: {error}</Notice> : null}
        {!loading && !error && chapters.length === 0 ? (
          <Notice>
            Data chapter belum ada. Import file firebase/database-seed.json ke Realtime Database lewat Firebase
            Console.
          </Notice>
        ) : null}

        <View>
          {chapters.map((chapter, index) => (
            <JourneyStop
              key={chapter.id}
              chapter={chapter}
              numeral={ROMAN[index] ?? String(index + 1)}
              done={completedCount(profile, chapter.id)}
              isLast={index === chapters.length - 1}
              onOpen={() => router.navigate('/peta')}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Satu pemberhentian di jalur perjalanan: penanda angka Romawi + kartu chapter */
function JourneyStop({
  chapter,
  numeral,
  done,
  isLast,
  onOpen,
}: {
  chapter: Chapter;
  numeral: string;
  done: number;
  isLast: boolean;
  onOpen: () => void;
}) {
  const active = chapter.status === 'active';
  const total = chapter.questCount || 0;
  const progress = total > 0 ? Math.min(done / total, 1) : 0;
  const finished = total > 0 && done >= total;

  return (
    <View style={styles.stop}>
      <View style={styles.rail}>
        <View style={[styles.marker, active ? styles.markerActive : styles.markerLocked]}>
          <Txt style={[styles.numeral, { color: active ? Colors.malam : Colors.wedelTerang }]}>{numeral}</Txt>
        </View>
        {!isLast ? <View style={[styles.line, !active && styles.lineLocked]} /> : null}
      </View>

      {active ? (
        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={`Chapter ${numeral}: ${chapter.title}. ${done} dari ${total} misi selesai.`}
          style={({ pressed }) => [styles.card, styles.cardActive, pressed && { opacity: 0.9 }]}>
          <Txt variant="tiny" color={Colors.prada}>
            {chapter.area}
          </Txt>
          <Txt variant="title">{chapter.title}</Txt>
          <Txt variant="small">{chapter.tagline}</Txt>

          <View style={{ gap: Spacing.two, marginTop: Spacing.two }}>
            <View
              style={styles.track}
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: total, now: done }}>
              <View style={[styles.fill, { width: `${progress * 100}%` }]} />
            </View>
            <Txt variant="label">
              {finished ? 'Semua misi selesai' : `${done}/${total} misi selesai`}
            </Txt>
          </View>

          <Button
            title={done === 0 ? 'Mulai petualangan' : finished ? 'Lihat peta' : 'Lanjutkan petualangan'}
            icon="map"
            onPress={onOpen}
            style={{ marginTop: Spacing.two }}
          />
        </Pressable>
      ) : (
        <View
          style={[styles.card, styles.cardLocked]}
          accessibilityLabel={`Chapter ${numeral}: ${chapter.title}. Coming soon, masih terkunci.`}>
          <View style={styles.lockedHead}>
            <Txt variant="tiny" color={Colors.wedelTerang} style={styles.lockedArea}>
              {chapter.area}
            </Txt>
            <View style={styles.soonChip}>
              <FontAwesome6 name="lock" size={10} color={Colors.wedelTerang} />
              <Txt variant="tiny" color={Colors.wedelTerang}>
                Coming Soon
              </Txt>
            </View>
          </View>
          <Txt variant="heading" color={Colors.wedelTerang}>
            {chapter.title}
          </Txt>
          <Txt variant="small" color={Colors.wedelTerang} style={{ opacity: 0.85 }}>
            {chapter.tagline}
          </Txt>
        </View>
      )}
    </View>
  );
}

const MARKER = 40;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.malam },
  scroll: {
    padding: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.five,
    gap: Spacing.four,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  greeting: { gap: Spacing.one, paddingTop: Spacing.two },
  pointsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.two,
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
    borderRadius: Radius.chip,
    borderWidth: 1,
    borderColor: Colors.pradaRedup,
  },
  stop: { flexDirection: 'row', gap: Spacing.three },
  rail: { width: MARKER, alignItems: 'center' },
  marker: {
    width: MARKER,
    height: MARKER,
    borderRadius: MARKER / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerActive: { backgroundColor: Colors.prada },
  markerLocked: { borderWidth: 1.5, borderColor: Colors.wedel, borderStyle: 'dashed' },
  numeral: { fontFamily: Fonts.display, fontSize: 16, lineHeight: 20 },
  line: { flex: 1, width: 2, backgroundColor: Colors.pradaRedup, marginVertical: Spacing.one },
  lineLocked: { backgroundColor: Colors.wedel },
  card: { flex: 1, minWidth: 0, marginBottom: Spacing.four, padding: Spacing.four, gap: Spacing.one },
  cardActive: {
    backgroundColor: Colors.jati,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.jatiTerang,
  },
  cardLocked: {
    borderRadius: Radius.control,
    borderWidth: 1,
    borderColor: Colors.wedel,
    paddingVertical: Spacing.three,
  },
  lockedHead: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  // Teks area membungkus ke baris berikutnya; chip tidak pernah menyusut
  lockedArea: { flex: 1, flexShrink: 1 },
  soonChip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, flexShrink: 0 },
  track: { height: 6, borderRadius: 3, backgroundColor: Colors.jatiTerang, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: Colors.prada, borderRadius: 3 },
});
