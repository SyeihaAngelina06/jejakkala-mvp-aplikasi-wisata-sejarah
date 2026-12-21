import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LeafletMap, type LeafletMapHandle, type MapQuest } from '@/components/leaflet-map';
import { Button, Notice, Txt } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { DEMO_POSITION, useDemoMode } from '@/hooks/use-demo-mode';
import { useJurnal, useQuests, useUserProfile } from '@/hooks/use-firebase-data';
import { useLocation } from '@/hooks/use-location';
import { useAuth } from '@/lib/auth-context';
import { formatDistance, googleMapsRouteUrl, haversineMeters, UNLOCK_RADIUS_M } from '@/lib/geo';
import { parseCoordinates } from '@/lib/jurnal';

const CHAPTER_ID = 'kotagede';
/** Jarak kecil dari tepi bawah area peta (bilah tab sudah disisihkan NativeTabs) */
const EDGE = 12;
/** Tinggi kira-kira teks atribusi Leaflet di pojok kanan bawah */
const ATTRIBUTION_H = 16;

export default function PetaScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<LeafletMapHandle>(null);
  const { user } = useAuth();
  const { data: quests, loading, error } = useQuests(CHAPTER_ID);
  const { data: profile } = useUserProfile(user?.uid);
  const { data: jurnal } = useJurnal(user?.uid);
  const { demo, toggle } = useDemoMode();
  const gps = useLocation();
  const [selectedMission, setSelectedMission] = useState<string | null>(null);
  const [sheetHeight, setSheetHeight] = useState(0);

  const progress = profile?.progress?.[CHAPTER_ID] ?? {};
  // Saat Mode Demo aktif, posisi pemain disimulasikan di Kotagede
  const position = demo ? DEMO_POSITION : gps.position;

  /** Hitung jarak Haversine dan status tiap titik */
  const rows = useMemo(
    () =>
      quests.map((q) => {
        const distance = position ? haversineMeters(position, q) : null;
        const done = !!progress[q.id];
        const inRange = demo || (distance != null && distance <= UNLOCK_RADIUS_M);
        const state: MapQuest['state'] = done ? 'done' : inRange ? 'open' : 'far';
        return { quest: q, distance, done, inRange, state };
      }),
    [quests, position, progress, demo],
  );

  // Kartu detail hanya muncul setelah marker ditekan
  const selected = rows.find((r) => r.quest.id === selectedMission) ?? null;

  const mapQuests: MapQuest[] = rows.map((r) => ({
    id: r.quest.id,
    order: r.quest.order,
    name: r.quest.name,
    lat: r.quest.lat,
    lng: r.quest.lng,
    state: r.state,
  }));

  // Jejak dari Buku Jejak ikut tampil di peta (Read dari CRUD jurnal/{uid})
  const notes = useMemo(
    () =>
      jurnal.flatMap((j) => {
        const p = parseCoordinates(j.coordinates);
        const note = (j.note || '').trim();
        const excerpt = note.length > 120 ? `${note.slice(0, 117).trimEnd()}...` : note;
        return p ? [{ id: j.id, title: j.title, note: excerpt, lat: p.lat, lng: p.lng }] : [];
      }),
    [jurnal],
  );

  const doneCount = rows.filter((r) => r.done).length;
  // Ruang bawah peta yang tertutup kartu misi (0 saat kartu tertutup)
  const sheetSpace = selected && sheetHeight > 0 ? sheetHeight + EDGE : 0;

  function openNavigation() {
    if (!selected) return;
    Linking.openURL(googleMapsRouteUrl(selected.quest, demo ? null : gps.position));
  }

  function startMission() {
    if (!selected) return;
    router.push({ pathname: '/misi/[questId]', params: { questId: selected.quest.id } });
  }

  return (
    <View style={styles.container}>
      <LeafletMap
        ref={mapRef}
        quests={mapQuests}
        notes={notes}
        user={position ? { lat: position.lat, lng: position.lng } : null}
        simulated={demo}
        selectedId={selected?.quest.id ?? null}
        padding={{ top: insets.top + 84, bottom: sheetSpace }}
        onSelectQuest={setSelectedMission}
        onDeselect={() => setSelectedMission(null)}
      />

      {/* Kepala: judul chapter & sakelar Mode Demo */}
      <View style={[styles.top, { paddingTop: insets.top + Spacing.two }]} pointerEvents="box-none">
        <View style={styles.titleCard}>
          <Txt variant="heading" numberOfLines={1}>
            Misteri Kotagede
          </Txt>
          <Txt variant="tiny">{doneCount}/{quests.length || 4} misi selesai</Txt>
        </View>
        <Pressable
          onPress={toggle}
          accessibilityRole="switch"
          accessibilityState={{ checked: demo }}
          accessibilityLabel="Mode Demo, simulasi lokasi"
          style={[styles.demoCard, demo && styles.demoCardOn]}>
          <View>
            <Txt variant="label" color={demo ? Colors.malam : Colors.gading}>
              Mode Demo
            </Txt>
            <Txt variant="tiny" color={demo ? Colors.malam : Colors.gadingRedup}>
              Simulasi lokasi
            </Txt>
          </View>
          <Switch
            value={demo}
            onValueChange={toggle}
            trackColor={{ false: Colors.jatiTerang, true: Colors.malam }}
            thumbColor={demo ? Colors.prada : Colors.gadingRedup}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        </Pressable>
      </View>

      {!demo && gps.message ? (
        <View style={[styles.gpsNotice, { top: insets.top + 84 }]}>
          <Notice tone="error">{gps.message}</Notice>
          <Button title="Coba lagi" icon="rotate-right" variant="ghost" onPress={gps.retry} />
        </View>
      ) : null}

      {/* Tombol peta */}
      <View style={[styles.fabs, { bottom: sheetSpace + ATTRIBUTION_H + EDGE }]}>
        <MapFab icon="location-crosshairs" label="Pusatkan ke posisiku" onPress={() => mapRef.current?.focusUser()} />
        <MapFab icon="expand" label="Tampilkan semua titik" onPress={() => mapRef.current?.fitAll()} />
      </View>

      {/* Status data: tampil hanya saat belum ada kartu detail */}
      {!selected && (loading || error || rows.length === 0) ? (
        <View style={styles.sheet}>
          {loading ? <ActivityIndicator color={Colors.prada} /> : null}
          {error ? <Notice tone="error">Gagal membaca titik misi: {error}</Notice> : null}
          {!loading && !error && rows.length === 0 ? (
            <Notice>Titik misi belum ada. Import firebase/database-seed.json ke Realtime Database.</Notice>
          ) : null}
        </View>
      ) : null}

      {/* Lembar bawah: detail titik, hanya setelah marker ditekan */}
      {selected ? (
        <View style={styles.sheet} onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}>
          <Pressable
            onPress={() => setSelectedMission(null)}
            accessibilityRole="button"
            accessibilityLabel="Tutup detail titik"
            hitSlop={8}
            style={styles.closeBtn}>
            <FontAwesome6 name="xmark" size={16} color={Colors.gadingRedup} />
          </Pressable>

          <View style={{ gap: 2, paddingRight: Spacing.five }}>
            <Txt variant="heading">{selected.quest.name}</Txt>
            <Txt variant="small" color={Colors.prada}>
              Ditunggu {selected.quest.npc.name}
            </Txt>
          </View>

          <StatusLine done={selected.done} inRange={selected.inRange} demo={demo} distance={selected.distance}
            accuracy={demo ? null : (gps.position?.accuracy ?? null)}
          />

          <View style={styles.actions}>
            <Button
              title={selected.done ? 'Ulangi cerita' : 'Mulai Misi'}
              icon={selected.inRange || selected.done ? 'scroll' : 'lock'}
              onPress={startMission}
              disabled={!selected.inRange && !selected.done}
              style={{ flex: 1 }}
            />
            <Button title="Navigasi" icon="route" variant="ghost" onPress={openNavigation} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function StatusLine({
  done,
  inRange,
  demo,
  distance,
  accuracy,
}: {
  done: boolean;
  inRange: boolean;
  demo: boolean;
  distance: number | null;
  accuracy: number | null;
}) {
  let icon: 'circle-check' | 'person-walking' | 'unlock' | 'satellite-dish' = 'person-walking';
  let color: string = Colors.gadingRedup;
  let text: string;

  const far = distance != null ? `${formatDistance(distance)} dari posisimu` : null;
  if (done) {
    icon = 'circle-check';
    color = Colors.daun;
    text = 'Misi selesai. Lencana sudah kamu dapatkan.';
  } else if (demo) {
    icon = 'unlock';
    color = Colors.prada;
    text = `Terbuka lewat Mode Demo${far ? `, ${far}` : ''}.`;
  } else if (inRange) {
    icon = 'unlock';
    color = Colors.prada;
    text = `Kamu sudah sampai${far ? ` (${far})` : ''}. Misi bisa dimulai.`;
  } else if (far) {
    text = `${far}. Dekati sampai ${UNLOCK_RADIUS_M} m untuk membuka misi.`;
  } else {
    icon = 'satellite-dish';
    text = 'Mencari posisimu lewat GPS...';
  }
  if (accuracy != null && !done) text += ` Akurasi GPS ±${Math.round(accuracy)} m.`;

  return (
    <View style={styles.status}>
      <FontAwesome6 name={icon} size={14} color={color} style={{ marginTop: 3 }} />
      <Txt variant="small" color={color} style={{ flex: 1 }}>
        {text}
      </Txt>
    </View>
  );
}

function MapFab({
  icon,
  label,
  onPress,
}: {
  icon: 'location-crosshairs' | 'expand';
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.fab, pressed && { opacity: 0.8 }]}>
      <FontAwesome6 name={icon} size={18} color={Colors.prada} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.malam },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  titleCard: {
    flex: 1,
    backgroundColor: 'rgba(28,18,12,0.92)',
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderWidth: 1,
    borderColor: Colors.jatiTerang,
  },
  demoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    backgroundColor: 'rgba(28,18,12,0.92)',
    borderRadius: Radius.control,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one,
    borderWidth: 1,
    borderColor: Colors.pradaRedup,
  },
  demoCardOn: { backgroundColor: Colors.prada, borderColor: Colors.prada },
  gpsNotice: { position: 'absolute', left: Spacing.three, right: Spacing.three, gap: Spacing.two },
  fabs: { position: 'absolute', right: EDGE, gap: Spacing.two },
  fab: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.jati,
    borderWidth: 1,
    borderColor: Colors.jatiTerang,
  },
  sheet: {
    position: 'absolute',
    left: Spacing.two,
    right: Spacing.two,
    bottom: EDGE,
    backgroundColor: Colors.malam,
    borderRadius: Radius.sheet,
    borderWidth: 1,
    borderColor: Colors.jatiTerang,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  closeBtn: {
    position: 'absolute',
    top: Spacing.three,
    right: Spacing.three,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  status: { flexDirection: 'row', gap: Spacing.two },
  actions: { flexDirection: 'row', gap: Spacing.two },
});
