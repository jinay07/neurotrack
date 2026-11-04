import { useEffect } from 'react';
import { Text, TextInput, Platform, StatusBar as RNStatusBar, LogBox } from 'react-native';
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
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { useAuth } from '../hooks/useAuth';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '../constants/colors';
import { useAssets } from 'expo-asset';

SplashScreen.preventAutoHideAsync();

LogBox.ignoreLogs([
  '[Reanimated] Dependencies should only be used on the web',
]);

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

  const [assetsLoaded] = useAssets([
    require('../assets/images/neurotrack_logo.png'),
    require('../assets/images/neurotrack-home-hero.png'),
  ]);

  const { isInitializing } = useAuth(); // Global auth listener starts here

  useEffect(() => {
    // Splash screen hiding is now handled by app/index.tsx to ensure seamless transition
    if (Platform.OS === 'android') {
      (RNStatusBar as any).setTranslucent?.(true);
      (RNStatusBar as any).setBackgroundColor?.('transparent');
    }
  }, [fontsLoaded, assetsLoaded]);

  if (!fontsLoaded || isInitializing || !assetsLoaded) return null;

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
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
          <Stack.Screen name="results/adhd" />
          <Stack.Screen name="results/asd" />
          <Stack.Screen name="results/dysgraphia" />
        </Stack>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
