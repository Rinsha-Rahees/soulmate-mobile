// Root entry point (Expo's default AppEntry requires "./App" at the
// project root). Handles the one thing that must happen before any screen
// renders — loading the Nunito family the entire design system is built
// on — and keeps the native splash screen up until that's done, then
// hands off to the real app tree in src/App.tsx.
import 'react-native-gesture-handler';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Nunito_400Regular,
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
} from '@expo-google-fonts/nunito';
import { colors } from '@/theme';
import App from '@/App';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito_400Regular,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      setReady(true);
    }
  }, [fontsLoaded, fontError]);

  const onLayoutRootView = useCallback(async () => {
    if (ready) {
      await SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.sage }}>
      <SafeAreaProvider>
        <View style={{ flex: 1, backgroundColor: colors.paper }} onLayout={onLayoutRootView}>
          <App />
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
