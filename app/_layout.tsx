import { useEffect } from 'react';
import { Text, TextInput } from 'react-native';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from '@expo-google-fonts/nunito';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAuth } from '../hooks/useAuth';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '../constants/colors';

SplashScreen.preventAutoHideAsync();

// ── Android text-clipping fix ─────────────────────────────────────────────────
// On Android, custom fonts (like Nunito) add extra internal padding that causes
// text to be clipped at the top/bottom. Setting includeFontPadding: false
// globally prevents this across the entire app.
if ((Text as any).defaultProps == null) {
  (Text as any).defaultProps = {};
}
(Text as any).defaultProps.style = [
  { includeFontPadding: false },
  (Text as any).defaultProps.style,
];

if ((TextInput as any).defaultProps == null) {
  (TextInput as any).defaultProps = {};
}
(TextInput as any).defaultProps.style = [
  { includeFontPadding: false },
  (TextInput as any).defaultProps.style,
];

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  const { isInitializing } = useAuth(); // Global auth listener starts here

  useEffect(() => {
    if (fontsLoaded && !isInitializing) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, isInitializing]);

  if (!fontsLoaded || isInitializing) null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: Colors.background }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="tests/dysgraphia" />
        <Stack.Screen name="tests/dyslexia" />
        <Stack.Screen name="tests/asd" />
        <Stack.Screen name="tests/adhd" />
        <Stack.Screen name="results/[disorder]" />
      </Stack>
    </GestureHandlerRootView>
  );
}
