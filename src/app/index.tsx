import { View } from 'react-native';

import { Txt } from '@/components/ui';
import { Colors } from '@/constants/theme';

export default function Index() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.malam }}>
      <Txt variant="hero">JejakKala</Txt>
    </View>
  );
}
