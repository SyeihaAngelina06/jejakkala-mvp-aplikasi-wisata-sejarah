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
import { AuthProvider, useAuth } from '@/lib/auth-context';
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
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      ) : (
        <SetupScreen />
      )}
    </ThemeProvider>
  );
}

/** Guard login: halaman utama hanya untuk user yang sudah masuk (Stack.Protected) */
function RootNavigator() {
  const { user, initializing } = useAuth();
  if (initializing) return null;
  const loggedIn = !!user;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.malam },
        headerTintColor: Colors.prada,
        headerTitleStyle: { fontFamily: Fonts.display, color: Colors.gading },
        contentStyle: { backgroundColor: Colors.malam },
        headerShadowVisible: false,
      }}>
      <Stack.Protected guard={loggedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="misi/[questId]" options={{ title: 'Misi' }} />
        <Stack.Screen name="forminputjurnal" options={{ title: 'Catat jejak baru' }} />
        <Stack.Screen name="formeditjurnal" options={{ title: 'Ubah jejak' }} />
      </Stack.Protected>
      <Stack.Protected guard={!loggedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
