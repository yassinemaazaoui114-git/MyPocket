// Takes over from the still start-up image, which shows the same empty wallet in the same place.
// Two notes drop in, the wallet catches them and clasps shut, then green hills rise over it and open into the app.
import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '@/lib/theme';
import { buzz, GLIDE } from './kit';
import { Wallet } from './wallet';
import { CREST, Wave } from './wave';

/** Must match `imageWidth` in app.json. */
export const SIZE = 220;
const FALL = Easing.in(Easing.quad);
const RISE_AT = 1180;

export function Opening({ onDone }: { onDone: () => void }) {
  const c = useTheme();
  const still = useReducedMotion();
  const { width, height } = useWindowDimensions();
  // Notes start far above the screen: the fall is measured in the notes' own travel (see Wallet).
  const back = useSharedValue(height / 2 / (260 * (SIZE / 1254)) + 2);
  const front = useSharedValue(height / 2 / (200 * (SIZE / 1254)) + 2);
  const clasp = useSharedValue(1);
  const dip = useSharedValue(0);
  const hills = [useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const fade = useSharedValue(1);

  useEffect(() => {
    const finish = () => onDone();
    if (still) {
      back.set(1);
      front.set(1);
      fade.set(withDelay(500, withTiming(0, { duration: 250 }, () => scheduleOnRN(finish))));
      return;
    }
    // Past its place, then back up: the notes sink into the wallet and settle.
    back.set(withDelay(160, withSequence(withTiming(0.55, { duration: 380, easing: FALL }), withSpring(1, { damping: 11, stiffness: 190 }))));
    front.set(withDelay(370, withSequence(withTiming(0.5, { duration: 380, easing: FALL }), withSpring(1, { damping: 11, stiffness: 190 }))));
    dip.set(withSequence(
      withDelay(540, withTiming(1, { duration: 70 })), withSpring(0, { damping: 12, stiffness: 300 }),
    ));
    clasp.set(withDelay(800, withSequence(withTiming(1.22, { duration: 130 }), withTiming(0.9, { duration: 90 }), withSpring(1, { damping: 9, stiffness: 320 }))));
    const taps = [setTimeout(() => buzz('key'), 550), setTimeout(() => buzz('key'), 760), setTimeout(() => buzz('pick'), 1010)];
    hills.forEach((hill, i) => hill.set(withDelay(RISE_AT + i * 110, withTiming(1, { duration: 620, easing: GLIDE }))));
    fade.set(withDelay(RISE_AT + 560, withTiming(0, { duration: 260 }, () => scheduleOnRN(finish))));
    return () => taps.forEach(clearTimeout);
    // Plays once, when the app starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const all = useAnimatedStyle(() => ({ opacity: fade.value }));
  const wallet = useAnimatedStyle(() => ({ transform: [{ translateY: dip.value * 12 }, { scaleY: 1 - dip.value * 0.04 }] }));
  const tall = height + CREST * 2;
  const layers = [
    { fill: c.pine, lean: 'left', lines: c.note },
    { fill: c.note, lean: 'right', lines: c.pine },
    { fill: c.bg, lean: 'left', lines: undefined },
  ] as const;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, all]}>
      {/* Anyone in a hurry can tap through. */}
      <Pressable aria-label="Skip the opening" onPress={onDone} style={[styles.stage, { backgroundColor: c.navy }]}>
        <Animated.View style={wallet}><Wallet size={SIZE} back={back} front={front} clasp={clasp} /></Animated.View>
        {layers.map((layer, i) => <Hill key={layer.fill} at={hills[i]} tall={tall}><Wave width={width} height={tall} {...layer} /></Hill>)}
      </Pressable>
    </Animated.View>
  );
}

function Hill({ at, tall, children }: { at: SharedValue<number>; tall: number; children: ReactNode }) {
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - at.value) * tall - CREST * at.value }] }));
  return <Animated.View pointerEvents="none" style={[styles.hill, rise]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  hill: { position: 'absolute', left: 0, top: 0 },
});
