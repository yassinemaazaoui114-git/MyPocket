import { Urbanist_500Medium, Urbanist_600SemiBold, Urbanist_700Bold, useFonts } from '@expo-google-fonts/urbanist';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { Appearance, AppState, Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { lockAtStart, useLook, watchLeaving } from '@/lib/lock';
import { catchUp, load, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { Lock } from '@/ui/lock';
import { Opening } from '@/ui/opening';
import { UndoBar } from '@/ui/undo-bar';
import { useTellNewVersion } from '@/ui/new-version';

SplashScreen.preventAutoHideAsync();

// These draw their own opening and closing, see ui/expand.tsx.
const OPENS = { presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } } as const;

export default function Layout() {
  const c = useTheme();
  const { onboarded, theme } = useStore();
  const [fonts, fontError] = useFonts({ Urbanist_500Medium, Urbanist_600SemiBold, Urbanist_700Bold });
  const [loaded, setLoaded] = useState(false);
  const [opening, setOpening] = useState(true);
  const ready = loaded && (fonts || !!fontError);
  const look = useLook();
  // Locked from the start: nothing behind the lock exists yet.
  const outside = opening && look === 'locked';
  useTellNewVersion(ready && !opening && look === 'open');

  useEffect(() => {
    load().finally(() => {
      lockAtStart();
      setLoaded(true);
    });
  }, []);
  useEffect(watchLeaving, []);
  // The app can stay in the background for days, so look again each time it comes back.
  useEffect(() => {
    if (!loaded) return;
    const sub = AppState.addEventListener('change', (now) => {
      if (now === 'active') catchUp();
    });
    return () => sub.remove();
  }, [loaded]);
  // Keyboards and other system parts follow the choice made in Settings.
  useEffect(() => {
    if (loaded && Platform.OS !== 'web') Appearance.setColorScheme(theme === 'system' ? 'auto' : theme);
  }, [loaded, theme]);
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
  }, [c.bg]);

  if (!ready) return null;
  return (
    // The still start-up image leaves once the moving one is laid out in the same place.
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }} onLayout={() => SplashScreen.hideAsync()}>
      <StatusBar style={opening || look !== 'open' || c.dark ? 'light' : 'dark'} />
      {!outside && (
        <View style={{ flex: 1 }} aria-hidden={look !== 'open'} importantForAccessibility={look === 'open' ? 'auto' : 'no-hide-descendants'}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
            <Stack.Protected guard={!onboarded}>
              <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
            </Stack.Protected>
            <Stack.Protected guard={onboarded}>
              <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
              <Stack.Screen name="settings" />
              <Stack.Screen name="buy" options={OPENS} />
              <Stack.Screen name="add" options={OPENS} />
              <Stack.Screen name="history" options={OPENS} />
              <Stack.Screen name="waiting" options={OPENS} />
              <Stack.Screen name="place" options={OPENS} />
              <Stack.Screen name="place-edit" options={OPENS} />
              <Stack.Screen name="move" options={OPENS} />
            </Stack.Protected>
            <Stack.Screen name="currency" />
          </Stack>
          <UndoBar />
        </View>
      )}
      {opening && !outside && <Opening onDone={() => setOpening(false)} />}
      {look !== 'open' && <Lock empty={opening} />}
    </GestureHandlerRootView>
  );
}
