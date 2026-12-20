import { Modal, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { Button, Kepeng, Txt } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { Badge } from '@/lib/types';

/**
 * Notifikasi "Misi Selesai! +100 Poin & Lencana Terbuka".
 * Satu-satunya animasi besar di aplikasi: koin kepeng muncul membesar.
 * Animasi Reanimated otomatis dimatikan jika HP memakai pengaturan kurangi gerakan.
 */
export function MissionComplete({
  visible,
  badge,
  points,
  alreadyDone,
  onBackToMap,
  onOpenProfile,
  onClose,
}: {
  visible: boolean;
  badge: Badge;
  points: number;
  alreadyDone: boolean;
  onBackToMap: () => void;
  onOpenProfile: () => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Animated.View entering={FadeIn.duration(200)} style={styles.card} accessibilityViewIsModal>
          <Animated.View entering={ZoomIn.springify().damping(12).delay(120)}>
            <Kepeng earned size={112} />
          </Animated.View>

          <View style={{ alignItems: 'center', gap: Spacing.one }}>
            <Txt variant="hero" style={{ color: Colors.prada, textAlign: 'center' }} accessibilityRole="header">
              Misi Selesai!
            </Txt>
            <Txt variant="label" style={{ textAlign: 'center' }}>
              {alreadyDone ? 'Kamu sudah pernah menyelesaikan misi ini' : `+${points} Poin & Lencana Terbuka`}
            </Txt>
          </View>

          <View style={styles.badgeBox}>
            <Txt variant="heading" style={{ textAlign: 'center' }}>
              {badge.name}
            </Txt>
            <Txt variant="small" style={{ textAlign: 'center' }}>
              {badge.description}
            </Txt>
          </View>

          <View style={{ alignSelf: 'stretch', gap: Spacing.two }}>
            <Button title="Kembali ke peta" icon="map" onPress={onBackToMap} />
            <Button title="Lihat koleksi lencana" variant="ghost" onPress={onOpenProfile} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12,8,5,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    gap: Spacing.four,
    padding: Spacing.four,
    paddingTop: Spacing.five,
    borderRadius: Radius.sheet,
    backgroundColor: Colors.malam,
    borderWidth: 1,
    borderColor: Colors.pradaRedup,
  },
  badgeBox: {
    alignSelf: 'stretch',
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: Radius.control,
    backgroundColor: Colors.jati,
  },
});
