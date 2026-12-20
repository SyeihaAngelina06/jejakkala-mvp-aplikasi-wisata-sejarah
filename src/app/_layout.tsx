import { Marcellus_400Regular } from '@expo-google-fonts/marcellus';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { SetupScreen } from '@/components/setup-screen';
import { Colors, Fonts } from '@/constants/theme';
import { isFirebaseConfigured } from '@/lib/firebase';

SplashScreen.preventAutoHideAsync();

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.prada,
    background: Colors.malam,
    card: Colors.malam,
    text: Colors.gading,
    border: Colors.jatiTerang,
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Marcellus_400Regular,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="light" />
      {isFirebaseConfigured ? (
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: Colors.malam },
            headerTintColor: Colors.prada,
            headerTitleStyle: { fontFamily: Fonts.display, color: Colors.gading },
            contentStyle: { backgroundColor: Colors.malam },
          }}
        />
      ) : (
        <SetupScreen />
      )}
    </ThemeProvider>
  );
}
