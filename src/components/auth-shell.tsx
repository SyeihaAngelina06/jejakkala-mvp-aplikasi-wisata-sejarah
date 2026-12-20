import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Txt } from '@/components/ui';
import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';

/** Kerangka halaman login & register: logotype di atas, form di bawah */
export function AuthShell({ subtitle, children }: { subtitle: string; children: ReactNode }) {
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <Ornament />
            <Txt variant="hero" style={styles.logotype} accessibilityRole="header">
              JejakKala
            </Txt>
            <Txt variant="small" style={{ textAlign: 'center' }}>
              Petualangan Sejarah Yogyakarta
            </Txt>
          </View>
          <View style={styles.form}>
            <Txt variant="heading">{subtitle}</Txt>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Ornamen garis emas dengan belah ketupat di tengah, meniru tepian kain prada */
function Ornament() {
  return (
    <View style={styles.ornament} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.rule} />
      <View style={styles.diamond} />
      <View style={styles.rule} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.malam },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.five,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  brand: { alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.five },
  logotype: { fontSize: 44, lineHeight: 52, color: Colors.prada, letterSpacing: 1 },
  ornament: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginBottom: Spacing.two },
  rule: { width: 48, height: 1, backgroundColor: Colors.pradaRedup },
  diamond: { width: 9, height: 9, backgroundColor: Colors.prada, transform: [{ rotate: '45deg' }] },
  form: { gap: Spacing.three },
});
