import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import { NativeTabs } from 'expo-router/native-tabs';

import { Colors, Fonts } from '@/constants/theme';

/** Bottom tab navigation (Acara 9 & 12) */
export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor={Colors.malam}
      indicatorColor={Colors.jatiTerang}
      iconColor={{ default: Colors.gadingRedup, selected: Colors.prada }}
      labelStyle={{
        default: { color: Colors.gadingRedup, fontFamily: Fonts.bodyMedium },
        selected: { color: Colors.prada, fontFamily: Fonts.bodySemi },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Beranda</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={<NativeTabs.Trigger.VectorIcon family={FontAwesome6} name="house" />}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="peta">
        <NativeTabs.Trigger.Label>Peta</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={<NativeTabs.Trigger.VectorIcon family={FontAwesome6} name="map-location-dot" />}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="jurnal">
        <NativeTabs.Trigger.Label>Buku Jejak</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={<NativeTabs.Trigger.VectorIcon family={FontAwesome6} name="feather" />}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profil">
        <NativeTabs.Trigger.Label>Profil</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={<NativeTabs.Trigger.VectorIcon family={FontAwesome6} name="user" />}
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
