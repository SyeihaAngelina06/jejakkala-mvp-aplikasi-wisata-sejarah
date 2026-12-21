import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Linking, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Notice, Txt } from '@/components/ui';
import { Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useJurnal, useQuests } from '@/hooks/use-firebase-data';
import { useAuth } from '@/lib/auth-context';
import { formatDistance, googleMapsRouteUrl, haversineMeters } from '@/lib/geo';
import { deleteJurnal, parseCoordinates } from '@/lib/jurnal';
import type { JurnalEntry, Quest } from '@/lib/types';

const CHAPTER_ID = 'kotagede';
/** Jejak dalam radius ini dianggap "dekat" titik misi */
const NEAR_QUEST_M = 150;
/** Di luar radius ini jarak ke titik misi tidak ditampilkan */
const SHOW_DISTANCE_M = 2000;

/** Teks lokasi jejak relatif ke titik misi terdekat (hanya tampilan, tidak disimpan) */
function nearestQuestLabel(coordinates: string, quests: Quest[]): string | null {
  const point = parseCoordinates(coordinates);
  if (!point || quests.length === 0) return null;
  let best: { quest: Quest; d: number } | null = null;
  for (const q of quests) {
    const d = haversineMeters(point, q);
    if (!best || d < best.d) best = { quest: q, d };
  }
  if (!best || best.d > SHOW_DISTANCE_M) return null;
  return best.d < NEAR_QUEST_M ? `Dekat ${best.quest.name}` : `${formatDistance(best.d)} dari ${best.quest.name}`;
}

export default function JurnalScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { data: entries, loading, error } = useJurnal(user?.uid);
  const { data: quests } = useQuests(CHAPTER_ID);
  const nearLabels = useMemo(
    () => Object.fromEntries(entries.map((e) => [e.id, nearestQuestLabel(e.coordinates, quests)])),
    [entries, quests],
  );
  const [refreshing, setRefreshing] = useState(false);

  // Data Firebase sudah realtime; refresh hanya umpan balik visual (seperti Acara 10)
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 600);
  }, []);

  // Delete dengan konfirmasi (Acara 11)
  function handleDelete(item: JurnalEntry) {
    Alert.alert('Hapus jejak ini?', `"${item.title}" akan dihapus dari Buku Jejak.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => {
          if (user) deleteJurnal(user.uid, item.id).catch((e) => Alert.alert('Gagal menghapus', e.message));
        },
      },
    ]);
  }

  // Edit: kirim data lewat params ke form edit (Acara 12)
  function handleEdit(item: JurnalEntry) {
    router.push({
      pathname: '/formeditjurnal',
      params: {
        id: item.id,
        title: item.title,
        note: item.note || '',
        coordinates: item.coordinates,
        accuration: item.accuration || '',
      },
    });
  }

  function openMap(item: JurnalEntry) {
    const point = parseCoordinates(item.coordinates);
    if (point) Linking.openURL(googleMapsRouteUrl(point));
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.prada} colors={[Colors.prada]} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={{ flex: 1, gap: Spacing.one }}>
              <Txt variant="title" accessibilityRole="header">
                Buku Jejak
              </Txt>
              <Txt variant="small">Temuan dari tempat bersejarah yang kamu datangi, lengkap dengan lokasinya.</Txt>
            </View>
            {error ? <Notice tone="error">Gagal membaca Buku Jejak: {error}</Notice> : null}
            {loading ? <ActivityIndicator color={Colors.prada} /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? (
            <View style={styles.empty}>
              <Txt variant="heading" style={{ textAlign: 'center' }}>
                Belum ada jejak
              </Txt>
              <Txt variant="small" style={{ textAlign: 'center' }}>
                Saat singgah di tempat bersejarah, catat apa yang kamu temukan: ukiran di gapura, cerita warga, atau
                rasa jajanan pasar. Lokasinya ikut tersimpan.
              </Txt>
              <Button title="Catat jejak pertama" icon="feather" onPress={() => router.push('/forminputjurnal')} />
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHead}>
              <Txt variant="label" style={{ flex: 1, fontSize: 16 }}>
                {item.title}
              </Txt>
              <View style={styles.actions}>
                <IconAction icon="pencil" label={`Edit ${item.title}`} color={Colors.prada} onPress={() => handleEdit(item)} />
                <IconAction icon="trash" label={`Hapus ${item.title}`} color={Colors.bata} onPress={() => handleDelete(item)} />
              </View>
            </View>
            {item.note ? (
              <Txt variant="small" numberOfLines={3} color={Colors.gading}>
                {item.note}
              </Txt>
            ) : null}
            {nearLabels[item.id] ? (
              <View style={styles.coords}>
                <FontAwesome6 name="landmark" size={12} color={Colors.gadingRedup} />
                <Txt variant="tiny" style={{ flexShrink: 1 }}>
                  {nearLabels[item.id]}
                </Txt>
              </View>
            ) : null}
            <Pressable onPress={() => openMap(item)} accessibilityRole="link" style={styles.coords}>
              <FontAwesome6 name="location-dot" size={12} color={Colors.prada} />
              <Txt variant="tiny" color={Colors.prada}>
                {item.coordinates}
                {item.accuration ? ` (akurasi ${item.accuration})` : ''}
              </Txt>
            </Pressable>
            {item.createdAt ? (
              <Txt variant="tiny">
                {new Date(item.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
              </Txt>
            ) : null}
          </View>
        )}
      />

      {entries.length > 0 ? (
        <Pressable
          onPress={() => router.push('/forminputjurnal')}
          accessibilityRole="button"
          accessibilityLabel="Catat jejak baru"
          style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]}>
          <FontAwesome6 name="plus" size={22} color={Colors.malam} />
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

function IconAction({
  icon,
  label,
  color,
  onPress,
}: {
  icon: 'pencil' | 'trash';
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={styles.iconBtn}>
      <FontAwesome6 name={icon} size={16} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.malam },
  list: {
    padding: Spacing.four,
    // Ruang untuk tombol + agar item terakhir tidak tertutup
    paddingBottom: 88,
    gap: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  header: { gap: Spacing.three, paddingTop: Spacing.two, marginBottom: Spacing.two },
  empty: { gap: Spacing.three, paddingVertical: Spacing.five, alignItems: 'stretch' },
  card: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.card,
    backgroundColor: Colors.jati,
  },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  actions: { flexDirection: 'row', gap: Spacing.one },
  iconBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18 },
  coords: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, alignSelf: 'flex-start' },
  fab: {
    position: 'absolute',
    // Menempel di pojok kanan bawah; bilah tab sudah disisihkan NativeTabs
    right: Spacing.three,
    bottom: Spacing.three,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.prada,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
  },
});
