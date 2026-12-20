/**
 * Token desain JejakKala.
 *
 * Palet diambil dari batik sogan dan prada (lapisan emas pada batik keraton):
 * dasar cokelat soga yang sangat gelap, permukaan kayu jati, aksen emas prada,
 * teks warna gading, dan indigo wedel untuk hal yang masih terkunci.
 */
import { Platform } from 'react-native';

export const Colors = {
  /** Latar utama: soga malam */
  malam: '#1C120C',
  /** Permukaan kartu: kayu jati */
  jati: '#2B1D14',
  /** Permukaan yang ditekan / garis tepi halus */
  jatiTerang: '#3D2A1C',
  /** Aksen utama: emas prada */
  prada: '#C9A24B',
  /** Emas redup untuk garis & ikon nonaktif */
  pradaRedup: '#7E6430',
  /** Teks utama: gading */
  gading: '#EFE3C8',
  /** Teks sekunder */
  gadingRedup: '#B3A487',
  /** Hal yang terkunci / coming soon: indigo wedel */
  wedel: '#2E3A55',
  wedelTerang: '#8592B3',
  /** Status berhasil */
  daun: '#8DB27A',
  /** Status gagal */
  bata: '#D0664B',
} as const;

export const Fonts = {
  /** Kapital bergaya prasasti, untuk judul */
  display: 'Marcellus_400Regular',
  body: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemi: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
} as const;

/** Skala tipografi (rasio ~1.25) */
export const Type = {
  hero: 34,
  title: 26,
  heading: 20,
  body: 16,
  small: 14,
  tiny: 12,
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Radius sengaja dibedakan per hierarki, bukan satu nilai untuk semua */
export const Radius = {
  chip: 999,
  control: 10,
  card: 18,
  sheet: 28,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 560;
