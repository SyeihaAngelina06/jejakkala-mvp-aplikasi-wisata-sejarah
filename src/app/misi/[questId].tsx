import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Txt } from '@/components/ui';
import { Colors } from '@/constants/theme';

export default function MisiScreen() {
  const { questId } = useLocalSearchParams<{ questId: string }>();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.malam }}>
      <Txt variant="heading">Misi {questId}</Txt>
    </View>
  );
}
