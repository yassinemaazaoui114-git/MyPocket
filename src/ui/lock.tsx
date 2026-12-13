import { useEffect } from 'react';
import { BackHandler, Keyboard, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { knock, useLook } from '@/lib/lock';
import { useTheme } from '@/lib/theme';
import { Button, COLUMN, GUTTER } from './kit';
import { SIZE } from './opening';
import { Wallet } from './wallet';

/** Covers everything. At start the wallet is empty, like the start-up image before it: its notes drop in once it opens. */
export function Lock({ empty }: { empty: boolean }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const locked = useLook() === 'locked';
  // High above the screen, or in the wallet.
  const notes = useSharedValue(empty ? 20 : 1);
  const clasp = useSharedValue(1);

  useEffect(() => {
    // Going back leaves Pocket, instead of moving the screens behind the lock.
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (locked) Keyboard.dismiss();
  }, [locked]);
  useEffect(() => {
    if (empty) void knock();
    // Asks by itself once, when the app starts. Coming back is handled in lib/lock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View exiting={FadeOut.duration(180)} style={[StyleSheet.absoluteFill, styles.stage, { backgroundColor: c.navy }]}>
      <Wallet size={SIZE} back={notes} front={notes} clasp={clasp} />
      {locked && (
        <Animated.View entering={FadeIn.duration(200)} style={[styles.bottom, { bottom: Math.max(insets.bottom, 12) + 12 }]}>
          <View style={styles.button}><Button label="Unlock" fill={c.note} ink={c.navy} onPress={() => void knock()} /></View>
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: GUTTER },
  button: { width: '100%', maxWidth: COLUMN },
});
