/**
 * Komponen UI dasar JejakKala: teks, tombol, input, dan koin lencana (kepeng).
 */
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { Colors, Fonts, Radius, Spacing, Type } from '@/constants/theme';

/* ---------- Teks ---------- */

type TxtVariant = 'hero' | 'title' | 'heading' | 'body' | 'small' | 'tiny' | 'label';

export function Txt({
  variant = 'body',
  color,
  style,
  ...props
}: TextProps & { variant?: TxtVariant; color?: string }) {
  return (
    <Text
      {...props}
      style={[textStyles[variant], color ? { color } : null, style as StyleProp<TextStyle>]}
    />
  );
}

const textStyles = StyleSheet.create({
  hero: {
    fontFamily: Fonts.display,
    fontSize: Type.hero,
    lineHeight: Type.hero * 1.15,
    color: Colors.gading,
    letterSpacing: 0.5,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: Type.title,
    lineHeight: Type.title * 1.2,
    color: Colors.gading,
  },
  heading: {
    fontFamily: Fonts.display,
    fontSize: Type.heading,
    lineHeight: Type.heading * 1.25,
    color: Colors.gading,
  },
  body: {
    fontFamily: Fonts.body,
    fontSize: Type.body,
    lineHeight: Type.body * 1.5,
    color: Colors.gading,
  },
  small: {
    fontFamily: Fonts.body,
    fontSize: Type.small,
    lineHeight: Type.small * 1.45,
    color: Colors.gadingRedup,
  },
  tiny: {
    fontFamily: Fonts.bodyMedium,
    fontSize: Type.tiny,
    lineHeight: Type.tiny * 1.4,
    color: Colors.gadingRedup,
  },
  label: {
    fontFamily: Fonts.bodySemi,
    fontSize: Type.small,
    lineHeight: Type.small * 1.3,
    color: Colors.gading,
  },
});

/* ---------- Tombol ---------- */

type IconName = ComponentProps<typeof FontAwesome6>['name'];

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'ghost' | 'quiet';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const isDisabled = disabled || loading;
  const fg = variant === 'primary' ? Colors.malam : Colors.prada;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        buttonStyles.base,
        buttonStyles[variant],
        pressed && !isDisabled && buttonStyles.pressed,
        isDisabled && buttonStyles.disabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <FontAwesome6 name={icon} size={15} color={fg} /> : null}
          <Text style={[buttonStyles.text, { color: fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const buttonStyles = StyleSheet.create({
  base: {
    minHeight: 50,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  primary: { backgroundColor: Colors.prada },
  ghost: { borderWidth: 1, borderColor: Colors.pradaRedup },
  quiet: { minHeight: 40, paddingHorizontal: Spacing.two },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.4 },
  text: { fontFamily: Fonts.bodyBold, fontSize: Type.body },
});

/* ---------- Input ---------- */

export function Field({
  label,
  error,
  style,
  ...props
}: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ gap: Spacing.one }}>
      <Txt variant="label">{label}</Txt>
      <TextInput
        placeholderTextColor={Colors.pradaRedup}
        selectionColor={Colors.prada}
        {...props}
        style={[fieldStyles.input, props.multiline && fieldStyles.multiline, error && fieldStyles.error, style]}
      />
      {error ? (
        <Txt variant="tiny" color={Colors.bata}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  input: {
    minHeight: 50,
    borderRadius: Radius.control,
    borderWidth: 1,
    borderColor: Colors.jatiTerang,
    backgroundColor: Colors.jati,
    paddingHorizontal: Spacing.three,
    color: Colors.gading,
    fontFamily: Fonts.body,
    fontSize: Type.body,
  },
  multiline: { minHeight: 110, paddingTop: 14, textAlignVertical: 'top' },
  error: { borderColor: Colors.bata },
});

/* ---------- Kotak pesan ---------- */

export function Notice({
  tone = 'info',
  children,
  style,
}: {
  tone?: 'info' | 'error' | 'success';
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const color = tone === 'error' ? Colors.bata : tone === 'success' ? Colors.daun : Colors.prada;
  const icon: IconName =
    tone === 'error' ? 'circle-exclamation' : tone === 'success' ? 'circle-check' : 'circle-info';
  return (
    <View style={[noticeStyles.box, { borderColor: color }, style]} accessibilityRole="alert">
      <FontAwesome6 name={icon} size={16} color={color} style={{ marginTop: 2 }} />
      <Txt variant="small" color={Colors.gading} style={{ flex: 1 }}>
        {children}
      </Txt>
    </View>
  );
}

const noticeStyles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.control,
    borderWidth: 1,
    borderLeftWidth: 4,
    backgroundColor: Colors.jati,
  },
});

/* ---------- Kepeng (koin lencana) ---------- */

/**
 * Lencana berbentuk kepeng: koin bundar berlubang persegi yang dulu dipakai
 * sebagai alat tukar di Jawa dan Bali. Yang belum didapat tampil sebagai
 * cetakan kosong bergaris putus-putus.
 */
export function Kepeng({ earned, size = 72 }: { earned: boolean; size?: number }) {
  const hole = size * 0.28;
  return (
    <View
      accessibilityLabel={earned ? 'Lencana terbuka' : 'Lencana terkunci'}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: earned ? Colors.prada : 'transparent',
        borderWidth: earned ? 0 : 1.5,
        borderStyle: earned ? 'solid' : 'dashed',
        borderColor: Colors.wedelTerang,
      }}>
      {earned ? (
        <View
          style={{
            position: 'absolute',
            width: size * 0.78,
            height: size * 0.78,
            borderRadius: size,
            borderWidth: 1.5,
            borderColor: Colors.pradaRedup,
          }}
        />
      ) : null}
      <View
        style={{
          width: hole,
          height: hole,
          backgroundColor: earned ? Colors.malam : 'transparent',
          borderWidth: earned ? 0 : 1.5,
          borderColor: Colors.wedelTerang,
          borderStyle: 'dashed',
        }}
      />
    </View>
  );
}
