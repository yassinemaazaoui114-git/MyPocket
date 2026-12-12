import type { RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Place } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import type { ViewRef } from './expand';
import { buzz, GLIDE, Tap, Txt } from './kit';
import { PlaceIcon } from './place-icon';

const ITEM = 54;
const HUB = 116;
const DEG = 180 / Math.PI;

/** Nearest slot for an angle. */
function slotOf(angle: number, slots: number) {
  'worklet';
  return ((Math.round((-angle * slots) / 360) % slots) + slots) % slots;
}

type Props = {
  size: number;
  /** Short lists repeat round the wheel in whole sets. */
  items: Place[];
  current: number;
  onTurn: (slot: number) => void;
  onEnter: () => void;
  /** The middle button, which the next screen opens from. */
  hub: RefObject<ViewRef | null>;
  income: boolean;
};

/** Turn it, flick it, or tap an icon to bring it to the top. The middle enters. */
export function Dial({ size, items, current, onTurn, onEnter, hub, income }: Props) {
  const c = useTheme();
  const angle = useSharedValue(0);
  const last = useSharedValue(0);
  const middle = size / 2;
  const SLOTS = items.length * Math.max(1, Math.floor(10 / items.length));
  const STEP = 360 / SLOTS;

  const turned = (slot: number) => {
    buzz('pick');
    onTurn(slot);
  };
  useAnimatedReaction(() => slotOf(angle.value, SLOTS), (now, before) => {
    if (before !== null && now !== before) scheduleOnRN(turned, now);
  });

  const turn = Gesture.Pan()
    .minDistance(4)
    .onStart((e) => {
      last.set(Math.atan2(e.y - middle, e.x - middle) * DEG);
    })
    .onUpdate((e) => {
      const now = Math.atan2(e.y - middle, e.x - middle) * DEG;
      angle.set(angle.get() + ((now - last.get() + 540) % 360) - 180);
      last.set(now);
    })
    .onEnd((e) => {
      // Speed around the wheel, carried on for a moment, then settled on a slot.
      const x = e.x - middle;
      const y = e.y - middle;
      const spin = ((x * e.velocityY - y * e.velocityX) / Math.max(1600, x * x + y * y)) * DEG;
      const to = Math.round((angle.get() + spin * 0.19) / STEP) * STEP;
      angle.set(withTiming(to, { duration: Math.min(800, 280 + Math.abs(to - angle.get()) * 2), easing: GLIDE }));
    });
  const tap = Gesture.Tap().onEnd((e) => {
    const from = Math.atan2(e.y - middle, e.x - middle) * DEG + 90;
    const steps = Math.round((((from + 540) % 360) - 180) / STEP);
    if (steps === 0) scheduleOnRN(onEnter);
    else angle.set(withTiming((Math.round(angle.get() / STEP) - steps) * STEP, { duration: 280 + Math.abs(steps) * 70, easing: GLIDE }));
  });
  const step = (by: number) => angle.set(withTiming((Math.round(angle.get() / STEP) - by) * STEP, { duration: 260, easing: GLIDE }));

  return (
    <View style={{ width: size, height: size }}>
      <GestureDetector gesture={Gesture.Exclusive(turn, tap)}>
        <View
          accessible
          role="slider"
          aria-label="Place"
          aria-valuetext={items[current % items.length].name}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
          style={[styles.wheel, { borderRadius: middle, backgroundColor: c.surface, borderColor: c.track }]}
        >
          {Array.from({ length: SLOTS }, (_, i) => (
            <Slot key={i} turn={i * STEP} scale={Math.min(1, 14 / SLOTS)} angle={angle} reach={middle - ITEM / 2 - 13} item={items[i % items.length]} on={i === current} />
          ))}
        </View>
      </GestureDetector>
      <View pointerEvents="box-none" style={styles.middle}>
        <Tap label={`Enter ${items[current % items.length].name}`} to={0.93} onPress={onEnter}>
          <View ref={hub} collapsable={false} style={[styles.hub, { backgroundColor: income ? c.ink : c.action }]}>
            <Txt size={18} weight={700} color={income ? c.onInk : c.onAction}>Enter</Txt>
          </View>
        </Tap>
      </View>
    </View>
  );
}

function Slot({ turn, scale, angle, reach, item, on }: { turn: number; scale: number; angle: SharedValue<number>; reach: number; item: Place; on: boolean }) {
  const c = useTheme();
  const place = useAnimatedStyle(() => {
    const at = turn + angle.value;
    return { transform: [{ rotate: `${at}deg` }, { translateY: -reach }, { rotate: `${-at}deg` }, { scale }] };
  });
  const lit = useAnimatedStyle(() => ({ opacity: withTiming(on ? 1 : 0, { duration: 140 }) }));
  return (
    <Animated.View style={[styles.item, place]}>
      <Animated.View style={[styles.lit, { backgroundColor: c.note }, lit]} />
      <View><PlaceIcon place={item} size={23} color={on ? c.navy : c.muted} strokeWidth={2} /></View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wheel: { ...StyleSheet.absoluteFill, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  item: { position: 'absolute', width: ITEM, height: ITEM, alignItems: 'center', justifyContent: 'center' },
  lit: { ...StyleSheet.absoluteFill, borderRadius: ITEM / 2 },
  middle: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  hub: { width: HUB, height: HUB, borderRadius: HUB / 2, alignItems: 'center', justifyContent: 'center' },
});
